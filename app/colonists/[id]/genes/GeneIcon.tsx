
"use client";

import { Dna } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type GeneIconProps = {
    iconURL: string | null;
    name: string;
    size?: number;
    fallbackColor?: string;
    iconColor?: string | null;
};

export default function GeneIcon({
    iconURL,
    name,
    size = 40,
    fallbackColor = "#A47791",
    iconColor,
}: GeneIconProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [imageFailed, setImageFailed] = useState(false);

    useEffect(() => {
        if (!iconURL || !iconColor) return;

        let cancelled = false;

        const image = new window.Image();

        image.onload = () => {
            if (cancelled) return;

            const canvas = canvasRef.current;
            const context = canvas?.getContext("2d", {
                willReadFrequently: true,
            });

            if (!canvas || !context) return;

            const pixelRatio = window.devicePixelRatio || 1;
            const canvasSize = Math.round(size * pixelRatio);

            canvas.width = canvasSize;
            canvas.height = canvasSize;

            // Draw the image using contain sizing.
            const scale = Math.min(
                canvasSize / image.naturalWidth,
                canvasSize / image.naturalHeight
            );

            const width = image.naturalWidth * scale;
            const height = image.naturalHeight * scale;

            const x = (canvasSize - width) / 2;
            const y = (canvasSize - height) / 2;

            context.clearRect(0, 0, canvasSize, canvasSize);
            context.drawImage(image, x, y, width, height);

            const imageData = context.getImageData(
                0,
                0,
                canvasSize,
                canvasSize
            );

            const pixels = imageData.data;

            const color = iconColor.match(/[0-9a-f]{2}/gi);

            if (!color || color.length < 3) return;

            const tintR = parseInt(color[0], 16);
            const tintG = parseInt(color[1], 16);
            const tintB = parseInt(color[2], 16);

            for (let i = 0; i < pixels.length; i += 4) {
                const alpha = pixels[i + 3];

                // Keep fully transparent pixels untouched.
                if (alpha === 0) continue;

                // Calculate the original pixel brightness.
                const brightness =
                    (0.299 * pixels[i] +
                        0.587 * pixels[i + 1] +
                        0.114 * pixels[i + 2]) / 255;

                // Apply the tint while retaining the original brightness.
                pixels[i] = Math.round(tintR * brightness);
                pixels[i + 1] = Math.round(tintG * brightness);
                pixels[i + 2] = Math.round(tintB * brightness);

                // Alpha is deliberately left unchanged.
            }

            context.putImageData(imageData, 0, 0);
        };

        image.onerror = () => {
            if (!cancelled) {
                setImageFailed(true);
            }
        };

        image.src = `/api/images/${iconURL}`;

        return () => {
            cancelled = true;
        };
    }, [iconURL, iconColor, size]);

    if (!iconURL || imageFailed) {
        return (
            <Dna
                size={size}
                color={fallbackColor}
            />
        );
    }

    if (!iconColor) {
        return (
            <img
                src={`/api/images/${iconURL}`}
                alt={name}
                width={size}
                height={size}
                onError={() => setImageFailed(true)}
                style={{
                    width: size,
                    height: size,
                    objectFit: "contain",
                    flexShrink: 0,
                }}
            />
        );
    }

    return (
        <canvas
            ref={canvasRef}
            role="img"
            aria-label={name}
            style={{
                display: "block",
                width: size,
                height: size,
                flexShrink: 0,
            }}
        />
    );
}
