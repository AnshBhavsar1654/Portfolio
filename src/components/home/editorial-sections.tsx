import { QuoteBlock } from "./quote-block";
import { Skills } from "./skills";

// Flat logo wall: every skill in one collection, no groups.
export function TechnicalToolkit() {
  return <Skills />;
}

// Centered quotes over the halftone portraits that BackdropStage fades in.
export function QuoteInterlude() {
  return (
    <div className="halo">
      <QuoteBlock />
    </div>
  );
}
