import { PUI_FEEDBACK_PRIVATE, PuiFeedbackScreenshotProvider } from './contracts';

export function feedbackBounds(target?: Element | DOMRect) {
    const rect =
        target instanceof Element
            ? target.getBoundingClientRect()
            : (target ?? new DOMRect(0, 0, innerWidth, innerHeight));
    const left = Math.max(0, rect.left);
    const top = Math.max(0, rect.top);
    return new DOMRect(
        left,
        top,
        Math.max(0, Math.min(innerWidth, rect.right) - left),
        Math.max(0, Math.min(innerHeight, rect.bottom) - top),
    );
}
export function feedbackWebp(canvas: HTMLCanvasElement) {
    return new Promise<Blob | null>((resolve) =>
        canvas.toBlob((blob) => resolve(blob?.type === 'image/webp' ? blob : null), 'image/webp', 0.92),
    );
}
type RegionTrack = MediaStreamTrack & { cropTo(target: unknown): Promise<void> };
export function displayMediaFeedback(): PuiFeedbackScreenshotProvider {
    let stream: MediaStream | undefined;
    let generation = 0;
    const close = () => {
        generation++;
        stream?.getTracks().forEach((track) => track.stop());
        stream = undefined;
    };
    return {
        close,
        async capture(target) {
            const current = generation;
            const crop = (window as Window & { CropTarget?: { fromElement(element: Element): Promise<unknown> } })
                .CropTarget;
            if (!crop || !navigator.mediaDevices?.getDisplayMedia) return null;
            const video = document.createElement('video');
            try {
                if (!stream?.active) {
                    const media = await navigator.mediaDevices.getDisplayMedia({
                        video: true,
                        audio: false,
                        preferCurrentTab: true,
                    } as DisplayMediaStreamOptions);
                    if (current !== generation) {
                        media.getTracks().forEach((track) => track.stop());
                        return null;
                    }
                    stream = media;
                    const track = media.getVideoTracks()[0] as RegionTrack;
                    await track.cropTo(await crop.fromElement(document.documentElement));
                }
                video.muted = true;
                video.srcObject = stream;
                await video.play();
                if (generation !== current) return null;
                const rect = feedbackBounds(target);
                if (!rect.width || !rect.height) return null;
                const canvas = document.createElement('canvas');
                const scale = Math.min(1, 1600 / Math.max(rect.width, rect.height));
                canvas.width = Math.round(rect.width * scale);
                canvas.height = Math.round(rect.height * scale);
                const context = canvas.getContext('2d');
                if (!context) return null;
                context.scale(scale, scale);
                context.translate(-rect.left, -rect.top);
                context.drawImage(video, 0, 0, innerWidth, innerHeight);
                for (const element of document.querySelectorAll(`${PUI_FEEDBACK_PRIVATE},[data-feedback-ui]`)) {
                    const area = element.getBoundingClientRect();
                    context.fillRect(area.left - 2, area.top - 2, area.width + 4, area.height + 4);
                }
                return await feedbackWebp(canvas);
            } catch {
                close();
                return null;
            } finally {
                video.srcObject = null;
            }
        },
    };
}
