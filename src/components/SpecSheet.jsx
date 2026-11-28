import { SPECS } from '../data/probe';

export default function SpecSheet() {
  return (
    <section className="spec-sheet" id="specifications" aria-labelledby="spec-title">
      <header className="spec-header">
        <div>
          <p className="section-kicker">CONCEPT SPECIFICATION</p>
          <h2 id="spec-title">概念规格</h2>
        </div>
        <p className="concept-disclaimer">
          <strong>概念设计</strong>
          这是一件原创轨道结构标本，不对应真实航天任务、工程尺寸或性能数据。
        </p>
      </header>

      <dl className="spec-grid">
        {SPECS.map((spec) => (
          <div className="spec-item" key={spec.label}>
            <dt>{spec.label}</dt>
            <dd>
              {spec.value}
              <span className="spec-note">{spec.note}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="unit-note">
        注：u 为模型展示单位，非米。太阳翼展宽按完全展开状态记录。
      </p>
    </section>
  );
}
