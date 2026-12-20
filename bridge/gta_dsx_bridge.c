/*
 * GTA VC DSX Mod - CLEO bridge DLL (64-bit).
 *
 * Loaded by CLEO Redux through the Dylib plugin. The JS script reads the game
 * state and calls these exports. This DLL only writes DSX packets to shared
 * memory and starts gta-vc-dsxhelper.exe, which talks to DSX from a separate
 * process (DSX ignores effect packets sent from inside the game process).
 */

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "gta_dsx_queue.h"

#define DSX_MOD_ID "gtavc-dsx"
#define HELPER_NAME "gta-vc-dsxhelper.exe"
#define TRIGGER_OFF 20

static HANDLE g_mapping = NULL;
static DsxQueue *g_queue = NULL;
static char g_helper_path[MAX_PATH];
static int g_inited = 0;
static FILE *g_log = NULL;
static DWORD g_last_haptic = 0;

static void log_line(const char *fmt, ...)
{
    if (!g_log)
        return;
    SYSTEMTIME t;
    GetLocalTime(&t);
    fprintf(g_log, "%02d:%02d:%02d.%03d ", t.wHour, t.wMinute, t.wSecond, t.wMilliseconds);
    va_list ap;
    va_start(ap, fmt);
    vfprintf(g_log, fmt, ap);
    fputc('\n', g_log);
    fflush(g_log);
    va_end(ap);
}

static int clampi(int v, int lo, int hi)
{
    return v < lo ? lo : v > hi ? hi : v;
}

static int open_queue(void)
{
    g_mapping = CreateFileMappingA(INVALID_HANDLE_VALUE, NULL, PAGE_READWRITE, 0,
                                   sizeof(DsxQueue), DSX_QUEUE_NAME);
    if (!g_mapping)
        return 0;
    g_queue = (DsxQueue *)MapViewOfFile(g_mapping, FILE_MAP_ALL_ACCESS, 0, 0,
                                        sizeof(DsxQueue));
    if (!g_queue) {
        CloseHandle(g_mapping);
        g_mapping = NULL;
        return 0;
    }
    g_queue->head = 0;
    g_queue->tail = 0;
    g_queue->connected = 0;
    g_queue->haptics = -1;
    g_queue->pid = (LONG)GetCurrentProcessId();
    g_queue->heartbeat = (LONG)GetTickCount();
    return 1;
}

static void find_helper(void)
{
    HMODULE self = NULL;
    if (!GetModuleHandleExA(GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS |
                            GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT,
                            (LPCSTR)&open_queue, &self))
        return;
    if (!GetModuleFileNameA(self, g_helper_path, MAX_PATH))
        return;
    char *slash = strrchr(g_helper_path, '\\');
    if (!slash)
        return;
    slash[1] = 0;
    strncat(g_helper_path, HELPER_NAME, MAX_PATH - strlen(g_helper_path) - 1);
}

static void start_helper(void)
{
    if (!g_helper_path[0])
        return;
    if (GetFileAttributesA(g_helper_path) == INVALID_FILE_ATTRIBUTES) {
        log_line("helper missing: %s", g_helper_path);
        return;
    }
    STARTUPINFOA info;
    PROCESS_INFORMATION process;
    memset(&info, 0, sizeof(info));
    info.cb = sizeof(info);
    memset(&process, 0, sizeof(process));
    DWORD flags = CREATE_NO_WINDOW | CREATE_BREAKAWAY_FROM_JOB;
    if (!CreateProcessA(g_helper_path, NULL, NULL, NULL, FALSE, flags,
                        NULL, NULL, &info, &process)) {
        flags = CREATE_NO_WINDOW;
    }
    if (CreateProcessA(g_helper_path, NULL, NULL, NULL, FALSE, flags,
                       NULL, NULL, &info, &process)) {
        log_line("helper started, pid %lu", (unsigned long)process.dwProcessId);
        CloseHandle(process.hThread);
        CloseHandle(process.hProcess);
    } else {
        log_line("helper start failed: %lu", (unsigned long)GetLastError());
    }
}

static void queue_push(const char *json)
{
    if (!g_queue)
        return;
    int length = (int)strlen(json);
    if (length <= 0 || length >= DSXQ_ENTRY)
        return;
    g_queue->heartbeat = (LONG)GetTickCount();
    int spins = 0;
    for (;;) {
        LONG head = g_queue->head;
        if (head - g_queue->tail < DSXQ_SLOTS) {
            memcpy(g_queue->entries[head % DSXQ_SLOTS], json, (size_t)length + 1);
            g_queue->head = head + 1;
            return;
        }
        if (++spins > 200)
            return;
        Sleep(1);
    }
}

static void packet_add_value(char *packet, int cap, int *used, int value)
{
    if (*used <= 0 || *used >= cap)
        return;
    int written = snprintf(packet + *used, (size_t)(cap - *used), ",%d", value);
    if (written > 0)
        *used += written;
}

static void packet_close(char *packet, int cap, int *used)
{
    if (*used > 0 && *used < cap)
        snprintf(packet + *used, (size_t)(cap - *used), "]}]}");
}

__declspec(dllexport) int gta_dsx_init(void)
{
    if (g_inited)
        return g_queue ? 1 : 0;

    char path[MAX_PATH];
    const char *base = getenv("LOCALAPPDATA");
    snprintf(path, sizeof(path), "%s\\gta-vc-dsx-bridge.log", base ? base : ".");
    g_log = fopen(path, "w");
    log_line("bridge init");

    if (!open_queue()) {
        log_line("shared memory failed: %lu", (unsigned long)GetLastError());
        return 0;
    }
    find_helper();
    log_line("helper path: %s", g_helper_path[0] ? g_helper_path : "(none)");
    start_helper();
    g_inited = 1;
    return 1;
}

__declspec(dllexport) int gta_dsx_trigger(int side, int mode, int v1, int v2, int v3, int v4)
{
    if (!g_inited)
        gta_dsx_init();
    if (!g_queue)
        return 0;
    side = side == 2 ? 2 : 1;
    if (mode <= 0 || mode == TRIGGER_OFF) {
        char packet[256];
        snprintf(packet, sizeof(packet),
                 "{\"ModId\":\"" DSX_MOD_ID "\",\"Diagnostics\":true,"
                 "\"Instructions\":[{\"Type\":1,\"Parameters\":[0,%d,%d]}]}",
                 side, TRIGGER_OFF);
        queue_push(packet);
        return 1;
    }
    char packet[256];
    int used = snprintf(packet, sizeof(packet),
                        "{\"ModId\":\"" DSX_MOD_ID "\",\"Diagnostics\":true,"
                        "\"Instructions\":[{\"Type\":1,\"Parameters\":[0,%d,%d",
                        side, clampi(mode, 0, 31));
    if (used > 0 && used < (int)sizeof(packet)) {
        if (mode == 21) {
            packet_add_value(packet, sizeof(packet), &used, clampi(v1, 0, 9));
            packet_add_value(packet, sizeof(packet), &used, clampi(v2, 0, 8));
        } else if (mode == 22) {
            packet_add_value(packet, sizeof(packet), &used, clampi(v1, 2, 7));
            packet_add_value(packet, sizeof(packet), &used, clampi(v2, 2, 8));
            packet_add_value(packet, sizeof(packet), &used, clampi(v3, 0, 8));
        } else if (mode == 23) {
            packet_add_value(packet, sizeof(packet), &used, clampi(v1, 0, 9));
            packet_add_value(packet, sizeof(packet), &used, clampi(v2, 0, 8));
            packet_add_value(packet, sizeof(packet), &used, clampi(v3, 1, 40));
        } else if (mode == 24) {
            packet_add_value(packet, sizeof(packet), &used, clampi(v1, 0, 8));
            packet_add_value(packet, sizeof(packet), &used, clampi(v2, 1, 9));
            packet_add_value(packet, sizeof(packet), &used, clampi(v3, 1, 8));
            packet_add_value(packet, sizeof(packet), &used, clampi(v4, 1, 8));
        } else {
            packet_add_value(packet, sizeof(packet), &used, clampi(v1, 0, 255));
            packet_add_value(packet, sizeof(packet), &used, clampi(v2, 0, 255));
        }
        packet_close(packet, sizeof(packet), &used);
    }
    queue_push(packet);
    return 1;
}

__declspec(dllexport) int gta_dsx_light(int red, int green, int blue, int brightness)
{
    if (!g_inited)
        gta_dsx_init();
    if (!g_queue)
        return 0;
    char packet[256];
    snprintf(packet, sizeof(packet),
             "{\"ModId\":\"" DSX_MOD_ID "\",\"Diagnostics\":true,"
             "\"Instructions\":[{\"Type\":2,\"Parameters\":[0,%d,%d,%d,%d]}]}",
             clampi(red, 0, 255), clampi(green, 0, 255), clampi(blue, 0, 255),
             clampi(brightness, 0, 255));
    queue_push(packet);
    return 1;
}

__declspec(dllexport) int gta_dsx_haptic(int waveform, int frequency, int intensity, int duration)
{
    if (!g_inited)
        gta_dsx_init();
    if (!g_queue)
        return 0;
    DWORD now = GetTickCount();
    if (now - g_last_haptic < 20)
        return 0;
    g_last_haptic = now;

    waveform = clampi(waveform, 0, 5);
    frequency = clampi(frequency, 20, 500);
    intensity = clampi(intensity, 0, 255);
    duration = clampi(duration, 1, 5000);

    char packet[256];
    int haptics = g_queue->haptics;
    if (haptics == 0) {
        snprintf(packet, sizeof(packet),
                 "{\"ModId\":\"" DSX_MOD_ID "\",\"Diagnostics\":true,"
                 "\"Instructions\":[{\"Type\":9,\"Parameters\":[0,%d,%d,%d]}]}",
                 intensity, intensity / 2, duration);
    } else {
        snprintf(packet, sizeof(packet),
                 "{\"ModId\":\"" DSX_MOD_ID "\",\"Diagnostics\":true,"
                 "\"Instructions\":[{\"Type\":10,\"Parameters\":[0,1,%d,%d,%d,%d]}]}",
                 waveform, frequency, intensity, duration);
    }
    queue_push(packet);
    return 1;
}

__declspec(dllexport) int gta_dsx_reset(void)
{
    if (!g_inited)
        gta_dsx_init();
    if (!g_queue)
        return 0;
    queue_push("{\"ModId\":\"" DSX_MOD_ID "\",\"Diagnostics\":true,"
               "\"Instructions\":[{\"Type\":7,\"Parameters\":[0]}]}");
    return 1;
}

BOOL APIENTRY DllMain(HMODULE module, DWORD reason, LPVOID reserved)
{
    (void)module;
    (void)reason;
    (void)reserved;
    return TRUE;
}
