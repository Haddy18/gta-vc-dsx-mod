#ifndef GTA_DSX_QUEUE_H
#define GTA_DSX_QUEUE_H

/* Shared memory between the CLEO bridge DLL (inside the game process) and the
 * helper process. DSX ignores effect packets sent from inside the game
 * process, so the DLL writes every packet here and the helper sends it.
 */
#define DSX_QUEUE_NAME "Local\\GtaVcDsxQueue"
#define DSXQ_SLOTS 64
#define DSXQ_ENTRY 256

typedef struct {
    volatile LONG head;      /* written by the bridge DLL */
    volatile LONG tail;      /* written by the helper */
    volatile LONG heartbeat; /* bridge alive stamp, GetTickCount */
    volatile LONG connected; /* last ping result, set by the helper */
    volatile LONG haptics;   /* IsSupportHaptics from the reply: -1 unknown,
                                0 the pad has no haptics, 1 it has */
    volatile LONG pid;       /* game process id, for the foreground check */
    char entries[DSXQ_SLOTS][DSXQ_ENTRY];
} DsxQueue;

#endif
