#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <shellapi.h>
#include <wrl.h>
#include <string>
#include <filesystem>
#include <fstream>
#include <algorithm>
#include "WebView2.h"

using Microsoft::WRL::ComPtr;
using Microsoft::WRL::Callback;
namespace fs = std::filesystem;

namespace {
constexpr wchar_t title[] = L"沙地突围 · Sandline";
constexpr wchar_t home[] = L"https://sandline.invalid/";
constexpr UINT fallback = WM_APP + 1;
HWND window = nullptr;
fs::path appData;
ComPtr<ICoreWebView2Controller> controller;
ComPtr<ICoreWebView2> view;
const BYTE* html = nullptr;
DWORD htmlSize = 0;

// WebView2 不可用时也能使用同一个离线包，不需要安装运行库或启动本地服务。
void openInBrowser() {
    const auto path = appData / L"Sandline.html";
    std::ofstream out(path, std::ios::binary | std::ios::trunc);
    out.write(reinterpret_cast<const char*>(html), htmlSize);
    out.close();
    if (!out || reinterpret_cast<INT_PTR>(ShellExecuteW(nullptr,L"open",path.c_str(),
        nullptr,nullptr,SW_SHOWNORMAL)) <= 32) {
        MessageBoxW(window,L"无法启动游戏，请检查 WebView2 或默认浏览器是否可用。",title,MB_ICONERROR);
    }
    DestroyWindow(window);
}

HRESULT checkStartup(HRESULT hr) {
    if (FAILED(hr) && window) PostMessageW(window,fallback,0,0);
    return S_OK;
}

void resizeView() {
    if (!controller) return;
    RECT area{};
    GetClientRect(window,&area);
    controller->put_Bounds(area);
}

HRESULT loadGame(ICoreWebView2Environment* env, ICoreWebView2Controller* control) {
    controller = control;
    if (FAILED(control->get_CoreWebView2(&view))) return E_FAIL;
    ComPtr<ICoreWebView2Settings> settings;
    if (SUCCEEDED(view->get_Settings(&settings))) {
        settings->put_IsStatusBarEnabled(FALSE);
        settings->put_AreDefaultContextMenusEnabled(FALSE);
        settings->put_IsZoomControlEnabled(FALSE);
        settings->put_AreHostObjectsAllowed(FALSE);
        settings->put_IsWebMessageEnabled(FALSE);
    }
    // 固定的虚拟来源让进度随 Windows 用户保存。所有请求均由内嵌资源响应。
    HRESULT hr = view->AddWebResourceRequestedFilter(L"*",COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL);
    if (FAILED(hr)) return hr;
    EventRegistrationToken token{};
    hr = view->add_WebResourceRequested(
        Callback<ICoreWebView2WebResourceRequestedEventHandler>(
        [environment = ComPtr<ICoreWebView2Environment>(env)](ICoreWebView2*,ICoreWebView2WebResourceRequestedEventArgs* args) -> HRESULT {
            ComPtr<ICoreWebView2WebResourceRequest> request;
            LPWSTR uri = nullptr;
            if (FAILED(args->get_Request(&request)) || FAILED(request->get_Uri(&uri))) return E_FAIL;
            const bool game = uri && wcscmp(uri,home)==0;
            CoTaskMemFree(uri);
            ComPtr<IStream> stream;
            if (game) stream.Attach(SHCreateMemStream(html,htmlSize));
            ComPtr<ICoreWebView2WebResourceResponse> response;
            HRESULT hr = environment->CreateWebResourceResponse(stream.Get(),game ? 200 : 404,
                game ? L"OK" : L"Not Found",
                L"Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\n"
                L"Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; "
                L"script-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'",
                &response);
            return FAILED(hr) ? hr : args->put_Response(response.Get());
        }).Get(),&token);
    if (FAILED(hr)) return hr;
    resizeView();
    controller->put_IsVisible(TRUE);
    controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
    return view->Navigate(home);
}

void startWebView() {
    const auto profile = appData / L"Profile";
    checkStartup(CreateCoreWebView2EnvironmentWithOptions(nullptr,profile.c_str(),nullptr,
        Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(
        [](HRESULT result,ICoreWebView2Environment* env) -> HRESULT {
            if (!window) return S_OK;
            if (FAILED(result) || !env) return checkStartup(E_FAIL);
            return checkStartup(env->CreateCoreWebView2Controller(window,
                Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(
                [environment=ComPtr<ICoreWebView2Environment>(env)](HRESULT status,ICoreWebView2Controller* control) -> HRESULT {
                    if (!window) return S_OK;
                    if (FAILED(status) || !control) return checkStartup(E_FAIL);
                    return checkStartup(loadGame(environment.Get(),control));
                }).Get()));
        }).Get()));
}

LRESULT CALLBACK windowProc(HWND wnd,UINT message,WPARAM w,LPARAM l) {
    switch (message) {
    case WM_SIZE:
        if (controller) controller->put_IsVisible(w != SIZE_MINIMIZED);
        if (w != SIZE_MINIMIZED) resizeView();
        return 0;
    case WM_DPICHANGED: {
        const auto rect = reinterpret_cast<const RECT*>(l);
        SetWindowPos(wnd,nullptr,rect->left,rect->top,rect->right-rect->left,rect->bottom-rect->top,
            SWP_NOZORDER | SWP_NOACTIVATE);
        return 0;
    }
    case WM_MOVE:
        if (controller) controller->NotifyParentWindowPositionChanged();
        return 0;
    case WM_SETFOCUS:
        if (controller) controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
        return 0;
    case WM_GETMINMAXINFO:
        reinterpret_cast<MINMAXINFO*>(l)->ptMinTrackSize = {640,460};
        return 0;
    case WM_PAINT: {
        PAINTSTRUCT paint{};
        HDC dc = BeginPaint(wnd,&paint);
        RECT rect{};
        GetClientRect(wnd,&rect);
        SetBkMode(dc,TRANSPARENT);
        SetTextColor(dc,RGB(255,205,66));
        DrawTextW(dc,L"SANDLINE   ·   正在加载游戏…",-1,&rect,DT_CENTER|DT_VCENTER|DT_SINGLELINE);
        EndPaint(wnd,&paint);
        return 0;
    }
    case fallback:
        openInBrowser();
        return 0;
    case WM_DESTROY:
        window = nullptr;
        if (controller) controller->Close();
        view.Reset();
        controller.Reset();
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcW(wnd,message,w,l);
}
}

int WINAPI wWinMain(HINSTANCE instance,HINSTANCE,PWSTR,int show) {
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    HRSRC data = FindResourceW(instance,MAKEINTRESOURCEW(101),RT_RCDATA);
    htmlSize = SizeofResource(instance,data);
    html = static_cast<const BYTE*>(LockResource(LoadResource(instance,data)));
    if (!html || !htmlSize) return 1;
    PWSTR local = nullptr;
    if (FAILED(SHGetKnownFolderPath(FOLDERID_LocalAppData,0,nullptr,&local))) return 1;
    appData = fs::path(local) / L"Sandline";
    CoTaskMemFree(local);
    std::error_code error;
    fs::create_directories(appData,error);
    if (error) {
        MessageBoxW(nullptr,L"无法创建游戏存档目录，请检查本地应用数据文件夹的写入权限。",title,MB_ICONERROR);
        return 1;
    }
    if (FAILED(CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED))) return 1;
    WNDCLASSW cls{};
    cls.lpfnWndProc = windowProc;
    cls.hInstance = instance;
    cls.hIcon = LoadIconW(instance,MAKEINTRESOURCEW(1));
    cls.hCursor = LoadCursorW(nullptr,IDC_ARROW);
    cls.hbrBackground = CreateSolidBrush(RGB(30,40,58));
    cls.lpszClassName = L"SandlineWindow";
    RegisterClassW(&cls);
    RECT work{};
    SystemParametersInfoW(SPI_GETWORKAREA,0,&work,0);
    const int width = (work.right-work.left)*9/10, height = (work.bottom-work.top)*9/10;
    window = CreateWindowW(cls.lpszClassName,title,WS_OVERLAPPEDWINDOW|WS_CLIPCHILDREN,
        (work.left+work.right-width)/2,(work.top+work.bottom-height)/2,width,height,
        nullptr,nullptr,instance,nullptr);
    if (!window) return 1;
    ShowWindow(window,show);
    UpdateWindow(window);
    startWebView();
    MSG msg{};
    while (GetMessageW(&msg,nullptr,0,0)>0) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }
    UnregisterClassW(cls.lpszClassName,instance);
    DeleteObject(cls.hbrBackground);
    CoUninitialize();
    return 0;
}
