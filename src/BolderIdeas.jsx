import {FlaskConical,Lightbulb,Sparkles} from 'lucide-react';
import ideas from '../data/bolder-ideas.json';
import {getConcept} from './content';
import {Evidence} from './widgets';

export default function BolderIdeas(){
  return <>
    <section className="panel text-panel recommendation judge-pick">
      <div className="eyebrow"><Sparkles size={17}/> Prototype proposals</div>
      <h2>Give the judge a device they can try to fool</h2>
      <p>Each design creates a visible surprise and a fair test. RatioLock is the strongest bet if the two optical channels pass the bench test. Night Shift gives the team a simpler fallback.</p>
    </section>
    {ideas.map(idea=>{
      const base=getConcept(idea.base);
      return <section key={idea.id} className="block bold-idea">
        <div className="section-intro"><div className="eyebrow">{idea.verdict}</div><h2>{idea.name}</h2><p>{idea.title}</p></div>
        <div className="dossier-grid">
          <article className="panel text-panel"><Evidence/><h3>What it looks like</h3><p>{idea.look}</p><h3>The moment judges remember</h3><p>{idea.moment}</p></article>
          <article className="panel text-panel"><div className="eyebrow"><FlaskConical size={17}/> Teacher-supervised dry-card test</div><h3>Minimum build</h3><p>{idea.build}</p><h3>What to measure</h3><p>{idea.prove}</p><h3>What could sink it</h3><p>{idea.trap}</p></article>
        </div>
        <div className="panel text-panel block bold-defense"><div className="eyebrow"><Lightbulb size={17}/> Judge question</div><p>{idea.defense}</p><a className="text-link" href={`#/competition/${base.id}/case`}>Read the {base.name} judging case</a></div>
      </section>;
    })}
    <div className="hero-actions block"><a className="button secondary" href="/docs/BOLDER-IDEAS.md" download>Download shortlist and decision guide</a></div>
  </>;
}
