/**
 * @file native_cocoa_window.m
 * @brief macOS Cocoa NSWindow + CAMetalLayer Native Viewer Backend matching
 *        the shared `ulg_view_window_t` C ABI (`headless_offscreen.h`).
 *
 * Guarded with `#ifdef __APPLE__` and compiled alongside `headless_offscreen.c`
 * into `libulg_view_native.dylib` via:
 *   clang -Wall -Wextra -Werror -fobjc-arc -framework Cocoa -framework Metal -framework QuartzCore ...
 */

#include "headless_offscreen.h"

#ifdef __APPLE__

#import <Cocoa/Cocoa.h>
#import <Metal/Metal.h>
#import <QuartzCore/CAMetalLayer.h>
#import <dispatch/dispatch.h>

#include <stdlib.h>
#include <string.h>

#define ULG_METAL_STAGING_RING_SLOTS 3u

typedef struct cocoa_metal_impl {
    void*     window_ref;     /* retained NSWindow* */
    void*     view_ref;       /* retained UlgMetalHostView* */
    void*     delegate_ref;   /* retained UlgWindowDelegate* */
    void*     metal_layer;    /* retained CAMetalLayer* */
    void*     mtl_device;     /* retained id<MTLDevice> */
    void*     mtl_queue;      /* retained id<MTLCommandQueue> */
    void*     mtl_staging_ring[ULG_METAL_STAGING_RING_SLOTS]; /* retained id<MTLTexture> */
    uint32_t  ring_slot;
    void*     frame_sem;      /* retained dispatch_semaphore_t */
    uint32_t* presented;
    uint32_t  pw;
    uint32_t  ph;
} cocoa_metal_impl_t;

static void run_on_main_sync(dispatch_block_t block) {
    if ([NSThread isMainThread]) {
        block();
    } else {
        dispatch_sync(dispatch_get_main_queue(), block);
    }
}

@interface UlgMetalHostView : NSView
@property (nonatomic, assign) ulg_view_window_t* ulgWindow;
@end

@implementation UlgMetalHostView
- (CALayer*)makeBackingLayer {
    CAMetalLayer* layer = [CAMetalLayer layer];
    layer.pixelFormat = MTLPixelFormatBGRA8Unorm;
    layer.framebufferOnly = NO;
    return layer;
}
- (BOOL)wantsUpdateLayer {
    return YES;
}
@end

@interface UlgWindowDelegate : NSObject <NSWindowDelegate>
@property (nonatomic, assign) ulg_view_window_t* ulgWindow;
@end

@implementation UlgWindowDelegate
- (BOOL)windowShouldClose:(NSWindow*)sender {
    (void)sender;
    if (self.ulgWindow) {
        self.ulgWindow->should_close = 1;
        ulg_view_event_t ev;
        memset(&ev, 0, sizeof(ev));
        ev.type = ULG_VIEW_EVENT_WINDOW_CLOSE;
        ev.width = self.ulgWindow->width;
        ev.height = self.ulgWindow->height;
        ulg_view_window_emit_event(self.ulgWindow, &ev);
    }
    return NO;
}

- (void)windowDidResize:(NSNotification*)notification {
    ulg_view_window_t* w = self.ulgWindow;
    if (!w) return;
    NSWindow* nsw = (NSWindow*)notification.object;
    if (!nsw || !nsw.contentView) return;
    NSRect bounds = nsw.contentView.bounds;
    int nw = (int)bounds.size.width;
    int nh = (int)bounds.size.height;
    if (nw > 0 && nh > 0) {
        cocoa_metal_impl_t* c = (cocoa_metal_impl_t*)w->impl;
        if (c && c->metal_layer) {
            CAMetalLayer* layer = (__bridge CAMetalLayer*)c->metal_layer;
            layer.drawableSize = CGSizeMake((CGFloat)nw, (CGFloat)nh);
        }
        if (nw != w->width || nh != w->height) {
            if (ulg_view_window_resize_surface(w, nw, nh) == ULG_VIEW_OK) {
                ulg_view_event_t ev;
                memset(&ev, 0, sizeof(ev));
                ev.type = ULG_VIEW_EVENT_WINDOW_RESIZE;
                ev.x = w->x;
                ev.y = w->y;
                ev.width = nw;
                ev.height = nh;
                ulg_view_window_emit_event(w, &ev);
            }
        }
    }
}
@end

int ulg_view_cocoa_metal_available(void) {
    @autoreleasepool {
        id<MTLDevice> dev = MTLCreateSystemDefaultDevice();
        return (dev != nil) ? 1 : 0;
    }
}

static int cocoa_available(void) {
    return ulg_view_cocoa_metal_available();
}

static int cocoa_create(ulg_view_window_t* w, const char* title) {
    @autoreleasepool {
        id<MTLDevice> device = MTLCreateSystemDefaultDevice();
        if (!device) return ULG_VIEW_EUNAVAILABLE;
        id<MTLCommandQueue> queue = [device newCommandQueue];
        if (!queue) return ULG_VIEW_EDEVICE;

        cocoa_metal_impl_t* c = (cocoa_metal_impl_t*)calloc(1u, sizeof(*c));
        if (!c) return ULG_VIEW_ENOMEM;

        dispatch_semaphore_t sem = dispatch_semaphore_create((long)ULG_METAL_STAGING_RING_SLOTS);
        if (!sem) {
            free(c);
            return ULG_VIEW_ENOMEM;
        }
        c->mtl_device = (__bridge_retained void*)device;
        c->mtl_queue = (__bridge_retained void*)queue;
        c->frame_sem = (__bridge_retained void*)sem;

        /* Ensure NSApplication singleton exists on main thread when running interactively */
        if ([NSThread isMainThread]) {
            [NSApplication sharedApplication];
            NSWindowStyleMask style = (w->flags & ULG_VIEW_WINDOW_BORDERLESS)
                ? NSWindowStyleMaskBorderless
                : (NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable);
            if (w->flags & ULG_VIEW_WINDOW_RESIZABLE) {
                style |= NSWindowStyleMaskResizable;
            }
            NSRect frame = NSMakeRect(100.0, 100.0, (CGFloat)w->width, (CGFloat)w->height);
            NSWindow* win = [[NSWindow alloc] initWithContentRect:frame
                                                        styleMask:style
                                                          backing:NSBackingStoreBuffered
                                                            defer:NO];
            if (win) {
                [win setReleasedWhenClosed:NO];
                UlgMetalHostView* view = [[UlgMetalHostView alloc] initWithFrame:NSMakeRect(0.0, 0.0, (CGFloat)w->width, (CGFloat)w->height)];
                view.ulgWindow = w;
                view.wantsLayer = YES;
                CAMetalLayer* layer = (CAMetalLayer*)view.layer;
                if ([layer isKindOfClass:[CAMetalLayer class]]) {
                    layer.device = device;
                    layer.pixelFormat = MTLPixelFormatBGRA8Unorm;
                    layer.drawableSize = CGSizeMake((CGFloat)w->width, (CGFloat)w->height);
                    layer.framebufferOnly = NO;
                    c->metal_layer = (__bridge_retained void*)layer;
                }
                UlgWindowDelegate* del = [[UlgWindowDelegate alloc] init];
                del.ulgWindow = w;
                [win setDelegate:del];
                [win setContentView:view];
                NSString* nsTitle = title ? ([NSString stringWithUTF8String:title] ?: @"") : @"ULG Metal View";
                [win setTitle:nsTitle];
                if (!(w->flags & ULG_VIEW_WINDOW_HIDDEN)) {
                    [win makeKeyAndOrderFront:nil];
                }
                c->window_ref = (__bridge_retained void*)win;
                c->view_ref = (__bridge_retained void*)view;
                c->delegate_ref = (__bridge_retained void*)del;
            }
        }

        w->impl = c;
        if (!(w->flags & ULG_VIEW_WINDOW_HIDDEN)) {
            ulg_view_event_t ev;
            memset(&ev, 0, sizeof(ev));
            ev.type = ULG_VIEW_EVENT_WINDOW_SHOW;
            ev.width = w->width;
            ev.height = w->height;
            ulg_view_window_emit_event(w, &ev);
        }
        return ULG_VIEW_OK;
    }
}

static void cocoa_destroy(ulg_view_window_t* w) {
    cocoa_metal_impl_t* c = (cocoa_metal_impl_t*)w->impl;
    if (!c) return;
    @autoreleasepool {
        /* Wait for all in-flight Metal staging ring blits to finish before releasing textures */
        if (c->frame_sem) {
            dispatch_semaphore_t sem = (__bridge dispatch_semaphore_t)c->frame_sem;
            for (uint32_t i = 0u; i < ULG_METAL_STAGING_RING_SLOTS; ++i) {
                dispatch_semaphore_wait(sem, DISPATCH_TIME_FOREVER);
            }
            for (uint32_t i = 0u; i < ULG_METAL_STAGING_RING_SLOTS; ++i) {
                dispatch_semaphore_signal(sem);
            }
        }

        /* Clear view/delegate back-pointers BEFORE closing NSWindow so no delegate callback can UAF */
        void* win_ptr = c->window_ref;
        void* view_ptr = c->view_ref;
        void* del_ptr = c->delegate_ref;
        c->window_ref = NULL;
        c->view_ref = NULL;
        c->delegate_ref = NULL;

        if (win_ptr || view_ptr || del_ptr) {
            run_on_main_sync(^{
                if (view_ptr) {
                    UlgMetalHostView* view = (__bridge_transfer UlgMetalHostView*)view_ptr;
                    view.ulgWindow = NULL;
                }
                if (del_ptr) {
                    UlgWindowDelegate* del = (__bridge_transfer UlgWindowDelegate*)del_ptr;
                    del.ulgWindow = NULL;
                }
                if (win_ptr) {
                    NSWindow* win = (__bridge_transfer NSWindow*)win_ptr;
                    [win setDelegate:nil];
                    [win orderOut:nil];
                    [win close];
                }
            });
        }
        if (c->metal_layer) {
            CAMetalLayer* layer = (__bridge_transfer CAMetalLayer*)c->metal_layer;
            (void)layer;
            c->metal_layer = NULL;
        }
        for (uint32_t i = 0u; i < ULG_METAL_STAGING_RING_SLOTS; ++i) {
            if (c->mtl_staging_ring[i]) {
                id<MTLTexture> tex = (__bridge_transfer id<MTLTexture>)c->mtl_staging_ring[i];
                (void)tex;
                c->mtl_staging_ring[i] = NULL;
            }
        }
        if (c->frame_sem) {
            dispatch_semaphore_t sem = (__bridge_transfer dispatch_semaphore_t)c->frame_sem;
            (void)sem;
            c->frame_sem = NULL;
        }
        if (c->mtl_queue) {
            id<MTLCommandQueue> q = (__bridge_transfer id<MTLCommandQueue>)c->mtl_queue;
            (void)q;
            c->mtl_queue = NULL;
        }
        if (c->mtl_device) {
            id<MTLDevice> dev = (__bridge_transfer id<MTLDevice>)c->mtl_device;
            (void)dev;
            c->mtl_device = NULL;
        }
    }
    free(c->presented);
    free(c);
    w->impl = NULL;
}

static int cocoa_set_size(ulg_view_window_t* w, int width, int height) {
    if (!w || width <= 0 || height <= 0 ||
        width > ULG_VIEW_WINDOW_MAX_DIM || height > ULG_VIEW_WINDOW_MAX_DIM) {
        return ULG_VIEW_EINVAL;
    }
    cocoa_metal_impl_t* c = (cocoa_metal_impl_t*)w->impl;
    __block int actual_w = width;
    __block int actual_h = height;
    @autoreleasepool {
        if (c && c->window_ref) {
            void* win_ptr = c->window_ref;
            run_on_main_sync(^{
                NSWindow* win = (__bridge NSWindow*)win_ptr;
                [win setContentSize:NSMakeSize((CGFloat)width, (CGFloat)height)];
                if (win.contentView) {
                    NSRect bounds = win.contentView.bounds;
                    int bw = (int)bounds.size.width;
                    int bh = (int)bounds.size.height;
                    if (bw > 0 && bh > 0 && bw <= ULG_VIEW_WINDOW_MAX_DIM && bh <= ULG_VIEW_WINDOW_MAX_DIM) {
                        actual_w = bw;
                        actual_h = bh;
                    }
                }
            });
        }
    }
    int st = ulg_view_window_resize_surface(w, actual_w, actual_h);
    if (st != ULG_VIEW_OK) return st;
    @autoreleasepool {
        if (c && c->metal_layer) {
            void* layer_ptr = c->metal_layer;
            run_on_main_sync(^{
                CAMetalLayer* layer = (__bridge CAMetalLayer*)layer_ptr;
                layer.drawableSize = CGSizeMake((CGFloat)actual_w, (CGFloat)actual_h);
            });
        }
    }
    ulg_view_event_t ev;
    memset(&ev, 0, sizeof(ev));
    ev.type = ULG_VIEW_EVENT_WINDOW_RESIZE;
    ev.x = w->x;
    ev.y = w->y;
    ev.width = actual_w;
    ev.height = actual_h;
    ulg_view_window_emit_event(w, &ev);
    return ULG_VIEW_OK;
}

static int cocoa_set_position(ulg_view_window_t* w, int x, int y) {
    w->x = x;
    w->y = y;
    cocoa_metal_impl_t* c = (cocoa_metal_impl_t*)w->impl;
    @autoreleasepool {
        if (c && c->window_ref) {
            void* win_ptr = c->window_ref;
            run_on_main_sync(^{
                NSWindow* win = (__bridge NSWindow*)win_ptr;
                [win setFrameOrigin:NSMakePoint((CGFloat)x, (CGFloat)y)];
            });
        }
    }
    return ULG_VIEW_OK;
}

static int cocoa_set_title(ulg_view_window_t* w, const char* title) {
    if (!title) return ULG_VIEW_EINVAL;
    cocoa_metal_impl_t* c = (cocoa_metal_impl_t*)w->impl;
    @autoreleasepool {
        if (c && c->window_ref) {
            NSString* nsTitle = [NSString stringWithUTF8String:title] ?: @"";
            void* win_ptr = c->window_ref;
            run_on_main_sync(^{
                NSWindow* win = (__bridge NSWindow*)win_ptr;
                [win setTitle:nsTitle];
            });
        }
    }
    return ULG_VIEW_OK;
}

static int cocoa_present(ulg_view_window_t* w) {
    cocoa_metal_impl_t* c = (cocoa_metal_impl_t*)w->impl;
    if (!c || !w->surface.pixels || !c->frame_sem) return ULG_VIEW_ESTATE;

    uint32_t sw = w->surface.width;
    uint32_t sh = w->surface.height;
    if (sw == 0u || sh == 0u || sw > ULG_VIEW_WINDOW_MAX_DIM || sh > ULG_VIEW_WINDOW_MAX_DIM) {
        return ULG_VIEW_EINVAL;
    }
    size_t n = (size_t)sw * (size_t)sh;
    if (c->pw != sw || c->ph != sh) {
        uint32_t* p = (uint32_t*)realloc(c->presented, n * sizeof(uint32_t));
        if (!p) return ULG_VIEW_ENOMEM;
        c->presented = p;
        c->pw = sw;
        c->ph = sh;
    }

    /* Convert XRGB8888 (0x00RRGGBB) into opaque BGRA8 little-endian (0xFFRRGGBB) */
    for (uint32_t r = 0u; r < sh; ++r) {
        const uint32_t* src = (const uint32_t*)(w->surface.pixels + (size_t)r * w->surface.pitch);
        uint32_t* dst = c->presented + (size_t)r * sw;
        for (uint32_t col = 0u; col < sw; ++col) {
            dst[col] = (src[col] & 0x00FFFFFFu) | 0xFF000000u;
        }
    }

    @autoreleasepool {
        dispatch_semaphore_t sem = (__bridge dispatch_semaphore_t)c->frame_sem;
        dispatch_semaphore_wait(sem, DISPATCH_TIME_FOREVER);

        uint32_t slot = c->ring_slot;
        c->ring_slot = (c->ring_slot + 1u) % ULG_METAL_STAGING_RING_SLOTS;

        id<MTLDevice> device = (__bridge id<MTLDevice>)c->mtl_device;
        id<MTLCommandQueue> queue = (__bridge id<MTLCommandQueue>)c->mtl_queue;
        id<MTLTexture> staging = c->mtl_staging_ring[slot]
            ? (__bridge id<MTLTexture>)c->mtl_staging_ring[slot]
            : nil;

        if (!staging || staging.width != sw || staging.height != sh) {
            if (c->mtl_staging_ring[slot]) {
                id<MTLTexture> old_tex = (__bridge_transfer id<MTLTexture>)c->mtl_staging_ring[slot];
                (void)old_tex;
                c->mtl_staging_ring[slot] = NULL;
            }
            MTLTextureDescriptor* td = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatBGRA8Unorm
                                                                                          width:sw
                                                                                         height:sh
                                                                                      mipmapped:NO];
            td.usage = MTLTextureUsageShaderRead;
            td.storageMode = MTLStorageModeShared;
            staging = [device newTextureWithDescriptor:td];
            if (!staging) {
                dispatch_semaphore_signal(sem);
                return ULG_VIEW_EDEVICE;
            }
            c->mtl_staging_ring[slot] = (__bridge_retained void*)staging;
        }

        [staging replaceRegion:MTLRegionMake2D(0u, 0u, sw, sh)
                   mipmapLevel:0u
                     withBytes:c->presented
                   bytesPerRow:(NSUInteger)sw * 4u];

        if (c->metal_layer && !(w->flags & ULG_VIEW_WINDOW_HIDDEN)) {
            CAMetalLayer* layer = (__bridge CAMetalLayer*)c->metal_layer;
            id<CAMetalDrawable> drawable = [layer nextDrawable];
            if (drawable && drawable.texture) {
                NSUInteger copyW = MIN((NSUInteger)sw, drawable.texture.width);
                NSUInteger copyH = MIN((NSUInteger)sh, drawable.texture.height);
                id<MTLCommandBuffer> cmd = [queue commandBuffer];
                id<MTLBlitCommandEncoder> blit = cmd ? [cmd blitCommandEncoder] : nil;
                if (!cmd || !blit) {
                    dispatch_semaphore_signal(sem);
                    return ULG_VIEW_EDEVICE;
                }
                [cmd addCompletedHandler:^(id<MTLCommandBuffer> _Nonnull cb) {
                    (void)cb;
                    dispatch_semaphore_signal(sem);
                }];
                [blit copyFromTexture:staging
                          sourceSlice:0u
                          sourceLevel:0u
                         sourceOrigin:MTLOriginMake(0u, 0u, 0u)
                           sourceSize:MTLSizeMake(copyW, copyH, 1u)
                            toTexture:drawable.texture
                     destinationSlice:0u
                     destinationLevel:0u
                    destinationOrigin:MTLOriginMake(0u, 0u, 0u)];
                [blit endEncoding];
                [cmd presentDrawable:drawable];
                [cmd commit];
                return ULG_VIEW_OK;
            }
        }
        dispatch_semaphore_signal(sem);
    }
    return ULG_VIEW_OK;
}

static int cocoa_read_presented(ulg_view_window_t* w, int x, int y, uint32_t* out_xrgb) {
    cocoa_metal_impl_t* c = (cocoa_metal_impl_t*)w->impl;
    if (!c || !c->presented || !out_xrgb ||
        x < 0 || y < 0 || (uint32_t)x >= c->pw || (uint32_t)y >= c->ph) {
        return ULG_VIEW_ESTATE;
    }
    *out_xrgb = c->presented[(size_t)y * c->pw + (size_t)x] & 0x00FFFFFFu;
    return ULG_VIEW_OK;
}

static void cocoa_pump(ulg_view_window_t* w) {
    (void)w;
    @autoreleasepool {
        if ([NSThread isMainThread] && NSApp != nil) {
            NSEvent* ev = nil;
            while ((ev = [NSApp nextEventMatchingMask:NSEventMaskAny
                                            untilDate:[NSDate distantPast]
                                               inMode:NSDefaultRunLoopMode
                                              dequeue:YES]) != nil) {
                [NSApp sendEvent:ev];
            }
        }
    }
}

const ulg_view_window_ops_t ulg_view_plat_window_cocoa_ops = {
    ULG_VIEW_BACKEND_COCOA,
    cocoa_available,
    cocoa_create,
    cocoa_destroy,
    cocoa_set_size,
    cocoa_set_position,
    cocoa_set_title,
    cocoa_present,
    cocoa_read_presented,
    cocoa_pump
};

#endif /* __APPLE__ */
