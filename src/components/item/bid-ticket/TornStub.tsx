import type { CSSProperties, Ref } from "react";
import { createPortal } from "react-dom";
import { BidStub, type BidStubProps } from "./BidStub";
import { stubClipPath } from "./tear-geometry";
import type { TornPiece } from "./useTearOff";

interface TornStubProps {
  piece: TornPiece;
  stub: BidStubProps;
  pieceRef: Ref<HTMLDivElement>;
}

function placement({ rect }: TornPiece): CSSProperties {
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

export function TornStub({ piece, stub, pieceRef }: TornStubProps) {
  return createPortal(
    <div
      ref={pieceRef}
      className="torn-stub"
      style={placement(piece)}
      inert
      aria-hidden="true"
    >
      <div
        className="torn-stub-paper paper"
        style={{
          clipPath: stubClipPath(piece.line),
          paddingInline: piece.rect.padX,
        }}
      >
        <BidStub {...stub} torn />
      </div>
    </div>,
    document.body,
  );
}
