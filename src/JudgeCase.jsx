import {BookOpen,ClipboardCheck,FlaskConical,Mic,Presentation} from 'lucide-react';
import cases from '../data/judge-cases.json';
import {defaults,initialConstraints,rankConcepts} from '../data/assessment.mjs';
import {concepts,costLabel} from './content';
import {Evidence,Table} from './widgets';

const rankings=rankConcepts(concepts,defaults,initialConstraints);

export default function JudgeCase({concept}) {
  const entry=cases[concept.id];
  const ranking=rankings.find(item=>item.concept.id===concept.id);
  const link=(id)=>`#/competition/${id}/case`;
  return <>
    <section className="panel text-panel recommendation judge-pick">
      <div className="eyebrow"><ClipboardCheck size={17}/> Team recommendation</div>
      <h2>Which device should we enter?</h2>
      <p><a href={link('glucotrace')}><strong>GlucoTrace</strong></a> is the strongest entry to finish and validate. Choose <a href={link('nephroratio')}><strong>NephroRatio</strong></a> if the team can demonstrate repeatable readings on both channels and explain why weak readings are withheld. That gives it the highest ceiling. <a href={link('tearprism')}><strong>TearPrism</strong></a> has the most striking display and the highest build risk.</p>
      <p className="caption">These are design judgments. Physical performance and judging outcomes are still open.</p>
    </section>
    <section className="section-intro"><h2>What judges evaluate</h2><p>The national rating form assigns 80 points to the display, 60 to the portfolio and 60 to the semifinal presentation and interview. Explaining impacts and demonstrating knowledge are double-weighted in their respective rounds.</p><a href="https://www.pca-tsa.org/HS/HS%20-%20Biotechnology%20Design.pdf" className="text-link" target="_blank" rel="noreferrer"><BookOpen size={16}/> Official rating form, pages 88–90</a></section>
    <section className="block"><Table head={['Concept','Best case for judges','Default team score','Dry prototype estimate']} rows={rankings.map(({concept:item,score,holds})=>[
      <a href={link(item.id)} aria-current={item.id===concept.id?'page':undefined}>{item.name}</a>,cases[item.id].position,
      `${score.toFixed(1)}${holds.length?' · support needed':''}`,costLabel(item.hardware.cost)
    ])}/><p className="caption">Team scores are internal planning scores out of 100. The official judges use their own rating form.</p></section>
    <section className="section-intro"><div className="eyebrow">{entry.position}</div><h2>{concept.name} judging case</h2><p>{entry.pitch}</p></section>
    <div className="dossier-grid">
      <article className="panel text-panel"><Evidence/><h3>What it would feel like at the table</h3><p>{entry.experience}</p></article>
      <article className="panel text-panel"><h3>Why it could win</h3><p>{entry.edge}</p><h3>What could cost it points</h3><p>{entry.risk}</p></article>
    </div>
    <div className="cards block">
      <article className="panel detail-card"><Presentation size={21}/><h3>Display</h3><p>{entry.display}</p></article>
      <article className="panel detail-card"><BookOpen size={21}/><h3>Portfolio</h3><p>{entry.portfolio}</p></article>
      <article className="panel detail-card"><Mic size={21}/><h3>Interview</h3><p>{entry.interview}</p></article>
    </div>
    <section className="panel text-panel block">
      <div className="eyebrow"><FlaskConical size={17}/> Proposed teacher-supervised dry-card test</div>
      <h3>Evidence needed to choose {concept.name}</h3><p>{entry.gate}</p>
      <h3>Figure to put in the portfolio</h3><p>{entry.figure}</p>
      <p className="caption">Default team score {ranking.score.toFixed(1)} / 100{ranking.holds.length?` · ${ranking.holds.join(' · ')}`:''}.</p>
      <div className="hero-actions"><a className="button primary" href={`#/concept/${concept.id}`}>Open scientific dossier</a><a className="button secondary" href="/docs/JUDGING-PORTFOLIO.md" download>Download portfolio guide</a></div>
    </section>
  </>;
}
