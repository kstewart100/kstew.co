import {
  CaseStudyColumn,
  CaseStudyHeroV2,
  CaseStudyMetaV2,
  CaseStudyNavV2,
  CaseStudyShellV2,
  v2BodyClassName,
  v2H2ClassName,
  v2H3ClassName,
  v2ImageClassName,
  v2ListClassName,
} from '../components/caseStudyV2';
import { FlexibleLiftCertaintyQuotes } from '../components/FlexibleLiftCertaintyQuotes';

const body = v2BodyClassName;
const h2 = v2H2ClassName;
const h3 = v2H3ClassName;
const img = v2ImageClassName;
const list = v2ListClassName;

export function FlexibleLiftConfidence() {
  return (
    <CaseStudyShellV2>
      {(bandRef) => (
        <>
          <CaseStudyHeroV2
            bandRef={bandRef}
            title="Naming a brand lift metric that 89% of users understood"
            src="/images/case-studies/flexible-lift-confidence/image.png"
            alt="Google Ads brand lift metrics showing Certainty of lift"
            caption="Brand lift results now show how certain we are that the campaign drove lift."
            meta={
              <CaseStudyMetaV2
                company="Google, Google Ads"
                role="Senior Content Designer"
                team="UX Designers, PMs, Engineers, Program Managers, Data Scientists, and UX Researchers"
              />
            }
          />

          <CaseStudyColumn>
            <p className={body}>
              Brand lift campaigns on Google Ads achieved statistical
              significance only about half the time, so many advertisers
              received vague insights like &ldquo;Your campaign drove an
              increase in awareness.&rdquo; A study could cost an advertiser
              thousands of dollars and return only &ldquo;Not enough
              data&rdquo; or &ldquo;No lift detected.&rdquo; Product management
              proposed lowering the statistical threshold from 90% and showing
              confidence levels directly in the product, so advertisers could
              see directional insights.
            </p>
            <p className={`${body} mt-6`}>
              I led the content design for one name and the product messaging
              around it, so both novices and experts could understand the
              concept from the product itself. In a survey of about 100 users,
              over 50% found brand lift easier to use, and 90% understood the
              metric from the name alone.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Set three rules for the name</h2>
            <ul className={`${list} mt-6`}>
              <li>
                Make statistics human by translating terminology into clear,
                trustworthy language
              </li>
              <li>
                Make the name self-explanatory, and put supporting information
                where it belongs
              </li>
              <li>
                Ground language choices in research, not convention
              </li>
            </ul>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Defined the two readers one name had to serve</h2>
            <p className={`${body} mt-6`}>
              The name had to serve two personas. The Stats Expert interpreted
              data confidently and acted as the team&apos;s go-to resource. The
              Stats Novice had little recent statistics experience and needed
              simplified, educational content.
            </p>
            <p className={`${body} mt-6`}>
              To ground the work, I ran a literature review across prior
              studies, brand and naming conventions, and educational materials.
              It surfaced useful patterns but no definitive name.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Replaced opinion with scoring criteria</h2>
            <p className={`${body} mt-6`}>
              Building on the team&apos;s earlier naming options and the
              literature review, I proposed &ldquo;Certainty of lift
              detection.&rdquo; Data science, PM and design partners doubted it
              at first. Meta and other companies used &ldquo;statistical
              significance&rdquo; in this context, and to them that was proof of
              an industry standard.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/flexible-lift-confidence/naming-options.png"
              alt="Naming options explored for the brand lift metric"
              loading="lazy"
              className="my-10 md:my-12 box-border block h-auto w-full max-w-full rounded-2xl bg-white p-8 shadow-[0px_8px_16px_rgba(19,27,61,0.12)] first:mt-0 last:mb-0 md:p-16"
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              I challenged that assumption with an evaluation framework that
              scored each option against our guidelines, user needs and plain
              language principles. The framework showed partners what I looked
              for in a name, from voice and tone to company research and plain
              language, so nothing was missed. It also let them weigh in on how
              I weighted each criterion.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/flexible-lift-confidence/naming-matrix.png"
              alt="Naming evaluation matrix comparing metric name options"
              loading="lazy"
              className={img}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              The analysis narrowed our options to two candidates:
              &ldquo;statistical significance&rdquo; (favored by data science
              stakeholders) and &ldquo;Certainty of lift detection&rdquo;
              (aligned with content standards). User research would determine
              the final choice.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Tested two terms in identical interfaces</h2>
            <p className={`${body} mt-6`}>
              My UX research partner and I designed a comparison study of both
              terms. My partner drafted the questions, with my input, and
              defined what success looked like. Participants viewed identical
              interfaces with different terminology, then explained their
              understanding of the metrics and their implications for campaign
              decisions.
            </p>
            <p className={`${body} mt-6`}>
              The study tested whether both user groups could understand the
              metric from the name alone, without tooltips or extra education.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              Around 80% of participants favored &ldquo;Certainty of lift
              detection&rdquo; across all user segments.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h3 className={h3}>Compared how users explained each term</h3>
            <div className="mt-6 space-y-6 md:space-y-0 md:grid md:grid-cols-2 md:gap-8">
              <div>
                <p className={`${body} font-semibold mb-2`}>
                  Statistical significance
                </p>
                <ul className={list}>
                  <li>Used across different contexts</li>
                  <li>
                    Some stats-savvy users preferred this because they already
                    used this language
                  </li>
                  <li>More universal term, specific to stats</li>
                  <li>Most users could not explain how it&apos;s calculated</li>
                </ul>
              </div>
              <div>
                <p className={`${body} font-semibold mb-2`}>
                  Certainty of lift detection
                </p>
                <ul className={list}>
                  <li>More specific term to lift</li>
                  <li>Users deduced the meaning by using context clues</li>
                  <li>
                    Lift detection meant they got lift, and certainty was how
                    accurate the results were
                  </li>
                  <li>
                    Both more and less stats-savvy users preferred this because
                    it was easier to understand and explain to others
                  </li>
                </ul>
              </div>
            </div>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Wrote one tooltip for every result</h2>
            <p className={`${body} mt-6`}>
              Next, the tooltip had to make results actionable, not just
              understandable. I explored what each certainty percentage should
              mean for the advertiser&apos;s next decision. Each iteration kept
              the same definition and changed the guidance by certainty level.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/flexible-lift-confidence/certainty-iterations.png"
              alt="Tooltip iterations exploring guidance for different certainty levels"
              loading="lazy"
              className="my-10 md:my-12 box-border block h-auto w-full max-w-full rounded-2xl bg-white p-8 shadow-[0px_8px_16px_rgba(19,27,61,0.12)] first:mt-0 last:mb-0 md:p-16"
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              Research revealed two primary use cases: some advertisers
              required statistical validation for major decisions, while others
              sought directional insights for ongoing optimization.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <FlexibleLiftCertaintyQuotes />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              The same number meant different things to different teams, so the
              tooltip needed to say what each certainty level supported, not
              just what it meant.
            </p>
            <p className={`${body} mt-6`}>
              The product, though, needed one tooltip that worked for every
              result. Rather than change the guidance at each level, I defined
              the metric once and gave a single reference point: results with
              90% certainty are the most reliable. Advertisers could then judge
              their own number against it.
            </p>
            <p className={`${body} mt-6`}>
              To align stakeholders on the tooltip language, I developed two
              versions—one using plain language and another with technical
              terminology. Once stakeholders saw that plain language could get a
              technical point across, we launched the plain-language version so
              both technical and non-technical users could understand and trust
              the results.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide caption="The launched tooltip.">
            <img
              src="/images/case-studies/flexible-lift-confidence/certainty-tooltip.png"
              alt="Launched plain-language Certainty of lift tooltip"
              loading="lazy"
              className="my-10 md:my-12 box-border block h-auto w-full max-w-full rounded-2xl bg-white p-8 shadow-[0px_8px_16px_rgba(19,27,61,0.12)] first:mt-0 last:mb-0 md:p-16"
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Confirmed the reading with a pre-launch survey</h2>
            <p className={`${body} mt-6`}>
              Before launch, our research partners ran a quantitative survey to
              confirm the first cohort read the metric as intended. Asked to
              describe &ldquo;Certainty of lift detection,&rdquo; 89% of
              selections (117 of 132) chose an accurate description. It gave us
              the data-backed signal to de-risk the launch. With that
              confidence, the team agreed to drop &ldquo;detection&rdquo; and
              simplify the name to &ldquo;Certainty of lift.&rdquo;
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/flexible-lift-confidence/survey-results.png"
              alt="Survey results confirming understanding of Certainty of lift"
              loading="lazy"
              className={img}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Learned what made the name work</h2>
            <p className={`${body} mt-6`}>
              Research beats internal preference: what felt
              &ldquo;oversimplified&rdquo; to stakeholders was what users could
              use.
            </p>
            <p className={`${body} mt-6`}>
              The collaboration made this work. My PM, data science and design
              partners were open and honest throughout, and willing to let
              advertisers show us what worked.
            </p>
            <p className={`${body} mt-6`}>
              The work also reached beyond my product area: it led to
              opportunities to update this naming convention in other Google Ads
              products, including Display &amp; Video 360.
            </p>
            <p className={`${body} mt-6`}>
              Next time, I&apos;d start with a content standards doc that makes
              the case for plain language across Google Ads, so other teams can
              build on it.
            </p>
          </CaseStudyColumn>

          <CaseStudyNavV2 slug="naming-a-brand-lift-metric-that-89-percent-of-users-understood" />
        </>
      )}
    </CaseStudyShellV2>
  );
}
