import React from 'react';

import {
  CaseStudyColumn,
  CaseStudyHeroV2,
  CaseStudyNavV2,
  CaseStudyShellV2,
  v2BodyClassName,
  v2H2ClassName,
  v2H3ClassName,
} from '../components/caseStudyV2';

const body = v2BodyClassName;
const h2 = v2H2ClassName;
const h3 = v2H3ClassName;

const pillClassName =
  'inline-flex items-center rounded-full border border-mist bg-mist/60 px-3 py-1 font-heading text-[14px] font-medium leading-normal text-ink/75';

const ctaClassName =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-cobalt px-7 py-3.5 text-base font-medium leading-[1.3] text-paper transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 active:scale-[0.97]';

type ProjectProps = {
  name: string;
  summary: string;
  challenge: React.ReactNode;
  approach: React.ReactNode;
  why: React.ReactNode;
  pills: string[];
  /** Omit while the project isn't public yet. */
  href?: string;
};

function Project({
  name,
  summary,
  challenge,
  approach,
  why,
  pills,
  href,
}: ProjectProps) {
  return (
    <CaseStudyColumn>
      <section className="border-t border-mist pt-10 md:pt-12">
        <h2 className={`${h2} !mt-0`}>{name}</h2>
        <p className={`${body} mt-4 text-ink`}>{summary}</p>

        <h3 className={h3}>The challenge</h3>
        <p className={`${body} mt-3`}>{challenge}</p>

        <h3 className={h3}>My approach</h3>
        <p className={`${body} mt-3`}>{approach}</p>

        <h3 className={h3}>Why</h3>
        <p className={`${body} mt-3`}>{why}</p>

        <ul className="mt-8 flex flex-wrap gap-2" aria-label="Skills">
          {pills.map((pill) => (
            <li key={pill} className={pillClassName}>
              {pill}
            </li>
          ))}
        </ul>

        <div className="mt-8">
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={ctaClassName}
            >
              See it in action <span aria-hidden>→</span>
            </a>
          ) : (
            <p className="font-mono text-sm text-ink/55">Coming soon</p>
          )}
        </div>
      </section>
    </CaseStudyColumn>
  );
}

export function ToolsAndExperiments() {
  return (
    <CaseStudyShellV2>
      {(bandRef) => (
        <>
          <CaseStudyHeroV2
            bandRef={bandRef}
            title="Exploring what’s next with tools and experiments"
            meta={
              <p className="m-0 text-center font-mono text-base font-bold leading-relaxed text-paper">
                Tools used: Figma, Claude, Cursor, and Magic Patterns
              </p>
            }
          />

          <CaseStudyColumn>
            <p className={body}>
              These are four projects I designed and built to explore what these
              new tools can actually do. Building them is how I follow my
              curiosity and find out what I love doing. All four follow the same
              rules: facts first, sources named, and the decision left to me.
            </p>
          </CaseStudyColumn>

          <Project
            name="Prspct"
            summary="A job-search app that helps people get responses and show up prepared."
            challenge="Mass-application tools push job seekers to apply everywhere, and most applications never get a response. People need traction: replies, and the preparation to show up well when they get them."
            approach="I designed and built a tracker for applications, contacts, interviews, materials and talking points, with a read on overall search health. An MCP server lets Claude use the same data in my other tools."
            why="It’s built around the habits that get responses: fewer, stronger-fit applications, a conversation before applying, specific referral asks and applying early."
            pills={[
              'AI experience design',
              'Content strategy',
              'Content structure',
              'Simplification',
              'Ambiguity navigation',
            ]}
            href="https://prspct.netlify.app/"
          />

          <Project
            name="Daily brief and work rhythms"
            summary="A morning briefing and planning system built from two Claude skills."
            challenge="My day was spread across Notion, Calendar, Gmail, a meal planner and a job tracker. Planning it each morning took time, and it was easy to plan more than the day could hold."
            approach="I wrote two Claude skills. One builds a one-page brief each morning: weather, calendar, a time-blocked plan, meals and chores. The other checks what’s due against the hours I have and turns vague tasks into a first step. Task updates and notes I leave on the page shape the next day’s brief."
            why="A plan that lays out tradeoffs instead of orders keeps the decision with me, and an honest hours check keeps work from leaking into evenings."
            pills={[
              'System instructions',
              'AI workflow fluency',
              'Quality heuristics',
              'Clear writing',
              'Behavior iteration',
              'Content structure',
            ]}
          />

          <Project
            name="Off/Feed"
            summary="A weekly issue of long-form videos that ends, instead of a feed that doesn’t."
            challenge="Recommendation feeds are built never to end, so watching one video easily turns into an evening of autoplay."
            approach="I built a weekly issue of 15 long-form videos, drawn from a fixed pool of 25 channels and tuned to nine videos I picked. Nothing autoplays, a time picker fits the issue to the time I have, and every issue ends."
            why="A finite issue with clear house rules turns endless scrolling into watching on purpose."
            pills={[
              'Content strategy',
              'Quality heuristics',
              'Design ethics',
              'Vibe coding',
            ]}
          />

          <Project
            name="Feedback skill"
            summary="A Claude skill that reviews writing from several perspectives and sources every change."
            challenge="Useful feedback on writing usually means waiting on other people, and an AI edit can quietly change facts or drift from copy I’ve already approved."
            approach="I’m building out the review loop from my resume skill. Every change is checked against an approved baseline and explained in a shared doc with its reason and source. On request, Claude also comments as different readers, such as a hiring manager or a recruiter, each labeled as a simulation."
            why="Seeing each change with its source keeps me the editor, and hearing several perspectives early surfaces gaps before a real reader finds them."
            pills={[
              'Evaluation design',
              'Reviewer guidelines',
              'Feedback integration',
              'System instructions',
              'Decision rationale',
            ]}
          />

          <CaseStudyNavV2 slug="exploring-whats-next-with-tools-and-experiments" />
        </>
      )}
    </CaseStudyShellV2>
  );
}
