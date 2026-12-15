export function GraduationCap() {
  return (
    <div className="graduation-art">
      <input id="pause-cap" type="checkbox" className="cap-pause" />
      <label htmlFor="pause-cap">Pause motion</label>
      <div className="cap-scene" aria-hidden="true">
        <div className="cap-shadow" />
        <div className="graduation-cap">
          <div className="cap-crown" />
          <div className="cap-board cap-board-edge" />
          <div className="cap-board cap-board-top">
            <span className="cap-button" />
            <span className="cap-cord" />
          </div>
          <div className="cap-tassel">
            <span />
          </div>
        </div>
      </div>
    </div>
  );
}
