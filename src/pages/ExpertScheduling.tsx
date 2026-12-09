import {
  CaseStudyColumn,
  CaseStudyHeroV2,
  CaseStudyMetaV2,
  CaseStudyNavV2,
  CaseStudyShellV2,
  v2BodyClassName,
  v2H2ClassName,
  v2ImageClassName,
  v2ListClassName,
  v2OrderedListClassName,
} from '../components/caseStudyV2';

const body = v2BodyClassName;
const h2 = v2H2ClassName;
const imgShadow = v2ImageClassName;
const list = v2ListClassName;
const orderedList = v2OrderedListClassName;

export function ExpertScheduling() {
  return (
    <CaseStudyShellV2>
      {(bandRef) => (
        <>
          <CaseStudyHeroV2
            bandRef={bandRef}
            title="Clearing the last step before tax experts get hired"
            src="/images/case-studies/expert-scheduling/hero-group-3766.png"
            alt="Future state concept for the scheduling tool"
            meta={
              <CaseStudyMetaV2
                company="Intuit, Virtual Expert Platform"
                role="Content Designer"
                team="UX Designers, Product Managers, Software Engineers, and Program Managers"
              />
            }
          />

          <CaseStudyColumn>
            <p className={body}>
              Every year, Intuit onboards thousands of TurboTax Live experts as
              seasonal employees. Before they can start helping customers, they
              need to set up their base schedule—something both the experts and
              Intuit&apos;s staffing team depend on.
            </p>
            <p className={`${body} mt-6`}>
              When experts aren&apos;t properly scheduled, staffing falls short.
              That creates manual work for program managers, and it can mean
              longer wait times for customers filing their taxes.
            </p>
            <p className={`${body} mt-6`}>
              A previous team had built a self-service tool, but it was
              overwhelming. Too much information and confusing instructions left
              experts stuck on what should have been straightforward.
            </p>
            <p className={`${body} mt-6`}>
              With a new tax season approaching, I led a content redesign of the
              scheduling tool. Submitting a schedule is the last step before a
              seasonal expert is officially hired. My goal: turn a frustrating
              hurdle into a step every new expert could finish, so they got hired
              and felt ready and confident about their new role.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Mapped where experts got stuck</h2>
            <p className={`${body} mt-6`}>
              Experts use the scheduling tool to set their weekly availability
              across a 12-week period before tax season begins.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              alt="Expert journey diagram"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/journey-image-293.png"
              className="my-10 md:my-12 box-border block h-auto w-full max-w-full rounded-2xl bg-white p-8 shadow-[0px_8px_16px_rgba(19,27,61,0.12)] first:mt-0 last:mb-0 md:p-16"
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              After an initial walkthrough, experts schedule their hours week by
              week—completing all 12 weeks before moving forward. Each week has
              different hour requirements based on expected demand, making it
              tricky to navigate. Once complete, experts review their full
              schedule, make adjustments, and submit.
            </p>
            <p className={`${body} mt-6`}>
              That week-by-week flow is where experts struggled. In my
              conversations with our PM, we kept seeing the same pattern: experts
              getting stuck partway through setting their schedule, and program
              managers doing manual work to get them unstuck.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Audited the content to see the whole story</h2>
            <p className={`${body} mt-6`}>
              While my PM and interaction design partners dove into specific
              problems and screens, I stepped back to look at the bigger
              picture—what story were we telling experts throughout this
              experience? No one asked for an audit. I was fielding a steady
              stream of ad hoc requests from my designer, one screen at a time,
              and I wanted to see everything from a single point of view.
            </p>
            <p className={`${body} mt-6`}>
              I built an audit deck and asked my PM, engineering and design
              teammates to weigh in. It covered the full workflow, using product
              screenshots, interface strings, design files, and data.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              alt="Audit slides"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/group-632525.png"
              className="my-10 md:my-12 box-border block h-auto w-full max-w-full rounded-2xl bg-white p-8 shadow-[0px_8px_16px_rgba(19,27,61,0.12)] first:mt-0 last:mb-0 md:p-16"
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>The audit surfaced four problems:</p>
            <ol className={`${orderedList} mt-6`}>
              <li>
                <strong>Too much up front.</strong> Every scheduling rule landed
                on a single onboarding screen, with no headings or visual
                hierarchy.
              </li>
              <li>
                <strong>The wrong moment.</strong> Introductory and training
                content appeared while experts were scheduling, when it belonged
                in an email or in training.
              </li>
              <li>
                <strong>Errors that only blamed.</strong> Messages said something
                was wrong but not how to fix it.
              </li>
              <li>
                <strong>Cold language.</strong> Requirements were framed as
                minimums and maximums instead of ranges experts could plan
                around.
              </li>
            </ol>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Set three principles to guide every change</h2>
            <p className={`${body} mt-6`}>
              The audit pointed us to three principles that shaped every change
              that followed:
            </p>
            <ul className={`${list} mt-6`}>
              <li>Give people information exactly when they need it</li>
              <li>Show people the progress they&apos;ve made</li>
              <li>
                Break big, complicated tasks into smaller pieces that
                don&apos;t feel intimidating
              </li>
            </ul>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Cut the onboarding screen to the essentials</h2>
            <p className={`${body} mt-6`}>
              The onboarding screen was the first thing new experts saw, and it
              asked them to read and remember every scheduling rule before they
              could start.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              alt="Original onboarding instructions screen"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/onboarding-original.png"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              Every rule sat on one screen, with no headings or hierarchy to help
              experts find what mattered.
            </p>
            <p className={`${body} mt-6`}>
              My first try added headings and broke the content into chunks. But
              I still had too much content.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn
            wide
            caption="The first mockup splits the content into smaller chunks and surfaces the most critical information."
          >
            <img
              alt="Redesigned instructions screen (first iteration)"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/onboarding-first-iteration.png"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              My design partner tested this version with experts, and they found
              it easier to scan and understand than the original—but it still
              asked experts to read too much.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn
            wide
            caption="A refined version of the screen with only the most important information needed to create their schedule."
          >
            <img
              alt="Refined onboarding instructions screen"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/onboarding-refined.png"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              With the visual design team, we cut content harder to keep experts
              from feeling overwhelmed.
            </p>
            <p className={`${body} mt-6`}>
              If experts would reasonably do something on their own, it
              didn&apos;t belong on the screen. Reminders like keeping your
              personal calendar handy or setting the correct time zone came out.
              Content like this had likely been added after a program manager saw
              a handful of people miss a step, but writing for those few weighed
              down the experience for everyone else.
            </p>
            <p className={`${body} mt-6`}>
              Before launching, I set the criteria for what needed to be on this
              screen. Working with stakeholders, we kept only the essentials and
              moved the rest to the moments when experts needed it.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              alt="Future state concept for the scheduling tool"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/future-state.png"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              Even after launch, my visual design partner and I kept refining
              the experience. This concept shows where we think it could go
              next—a tighter headline, a clearer hierarchy, and help that shows
              up exactly when experts need it.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Rewrote errors to point to the fix</h2>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              alt="Error message comparison showing original version (left) and first iteration (right)"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/error-message-mockup.png"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              Errors like &ldquo;Your hours don&apos;t meet
              requirements&rdquo; left experts asking: what requirements? What
              should I change?
            </p>
            <p className={`${body} mt-6`}>
              I pushed for a different approach: error messages should help
              people solve the problem, not just point it out. The default plan
              was to show each rule exactly as program managers had written it,
              leaving experts to work out what it meant for them and what they
              needed to change. I built consensus with my design partners and
              confirmed feasibility with engineering before pushing back with
              product managers.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              alt="Working spreadsheet documenting error message audit and revisions"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/06.jpg"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              I mapped every possible error with engineering and asked product
              managers what was technically possible. Errors could only fire
              after an expert saved the week, once they had already done the
              work. That showed me better guidance up front could prevent many
              errors.
            </p>
            <p className={`${body} mt-6`}>
              Every error came down to the hours an expert needed to add or
              remove to meet that week&apos;s requirements. The original
              experience had only three error states, too blunt to help. We
              expanded them into more specific states, each with messaging that
              pointed experts to the exact fix.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn
            wide
            caption="My first iteration of the redesigned error message with directive information."
          >
            <img
              alt="First iteration error message"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/error-first-iteration.png"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              For errors we couldn&apos;t prevent, we wrote messages that told
              experts exactly what to do. Each one started with the action they
              needed to take. &ldquo;Your hours don&apos;t meet
              requirements&rdquo; became &ldquo;Add 2 hours on Tuesday. You need
              between 4 and 8 hours on Tuesday.&rdquo; A message about a single
              day broke down when experts needed to adjust their hours across
              several days in the same week, so the launched version had to
              handle those more complex cases.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn
            wide
            caption="Launched error message that accounts for unseen use cases while providing schedule approval guidance."
          >
            <img
              alt="Launched error message"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/error-launched.png"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              We know life happens—childcare falls through, someone gets sick,
              plans change. My design and product partners decided to let experts
              skip a week and come back later, so people would keep moving
              through setup wherever they could. The launched messaging made that
              option clear. We wanted to be realistic about how people actually
              work while meeting our business needs.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Moved guidance to where experts needed it</h2>
          </CaseStudyColumn>

          <CaseStudyColumn
            wide
            caption="Original schedule screen before redesign."
          >
            <img
              alt="Original weekly scheduling interface"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/scheduling-original.png"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              The original interface gave experts every piece of information at
              once. Much of it, especially the long introductory text, belonged
              in an email or in training, not on the screen where experts
              scheduled their hours.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn
            wide
            caption="The first iteration with requirements content moved from instructions screen to scheduling interface."
          >
            <img
              alt="First iteration scheduling interface"
              loading="lazy"
              src="/images/case-studies/expert-scheduling/scheduling-first-iteration.png"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              We made three changes to fix this, following Intuit&apos;s content
              guidelines:
            </p>
            <ul className={`${list} mt-6`}>
              <li>
                Replaced cold &ldquo;minimum/maximum&rdquo; language with plain
                ranges, like &ldquo;4–8 hours&rdquo; a day and &ldquo;20–35
                hours&rdquo; a week
              </li>
              <li>
                Broke down complicated requirements into scannable, actionable
                chunks
              </li>
              <li>
                Moved important information to places where it made more sense
                to experts
              </li>
            </ul>
            <p className={`${body} mt-6`}>
              The final design focused on what experts needed—their scheduled
              hours front and center—with help available when needed, but not in
              the way.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Shipped a clearer path through scheduling</h2>
            <p className={`${body} mt-6`}>
              Working from first principles and established heuristics, we raised
              the bar on both design and content and resolved the problems the
              audit surfaced. Program managers and the people who managed expert
              schedules gave the redesign positive feedback.
            </p>
            <p className={`${body} mt-6`}>
              It&apos;s hard to separate content from the rest of the redesign,
              but the experience experts got was clearer: guidance that told
              them what to do, information in smaller pieces, and errors that
              explained how to fix the problem—not just that something was
              wrong.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Learned to define success from the start</h2>
            <p className={`${body} mt-6`}>
              Looking back, I&apos;d define how to measure success from the
              start. This project ran alongside other work, and I didn&apos;t
              push for a more holistic approach to tracking its impact. Next
              time, I&apos;d agree on a few measures up front, such as how many
              experts finish their schedule on time and how often program
              managers have to step in.
            </p>
          </CaseStudyColumn>

          <CaseStudyNavV2 slug="clearing-the-last-step-before-tax-experts-get-hired" />
        </>
      )}
    </CaseStudyShellV2>
  );
}
