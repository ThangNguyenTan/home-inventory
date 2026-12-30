import React, { useMemo } from "react";
import { View } from "react-native";
import QRCode from "qrcode";
import Svg, { Rect } from "react-native-svg";
import { COLORS } from "../theme/tokens";

export function QrMatrix({ value, size = 196 }: { value: string; size?: number }) {
  const modules = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
    const count = qr.modules.size;
    const data = qr.modules.data;
    const cells: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < count; y += 1) {
      for (let x = 0; x < count; x += 1) {
        if (data[y * count + x]) {
          cells.push({ x, y });
        }
      }
    }
    return { count, cells };
  }, [value]);

  const padding = 2;
  const viewBoxSize = modules.count + padding * 2;

  return (
    <View style={{ width: size, height: size, backgroundColor: COLORS.white }}>
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      >
        <Rect x={0} y={0} width={viewBoxSize} height={viewBoxSize} fill={COLORS.white} />
        {modules.cells.map((cell) => (
          <Rect
            key={`${cell.x}-${cell.y}`}
            x={cell.x + padding}
            y={cell.y + padding}
            width={1}
            height={1}
            fill={COLORS.ink}
          />
        ))}
      </Svg>
    </View>
  );
}
