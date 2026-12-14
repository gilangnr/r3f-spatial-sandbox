import { LETTERS } from "../data/letters";
import { useRoomStore } from "../store/useRoomStore";

export function LetterModal() {
  const activeLetterId = useRoomStore((s) => s.activeLetterId);
  const closeLetter = useRoomStore((s) => s.closeLetter);

  if (!activeLetterId) return null;
  const data = LETTERS[activeLetterId];
  if (!data) return null;

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && closeLetter()}>
      <article className="letter-modal">
        <div className="letter-tag">{data.tag}</div>
        <h2 className="letter-title">{data.title}</h2>
        <div className="letter-body">
          {data.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
        <div className="letter-footer">
          <p className="letter-sign">{data.sign}</p>
          <button type="button" className="modal-close" onClick={closeLetter}>
            Tutup Surat
          </button>
        </div>
      </article>
    </div>
  );
}
