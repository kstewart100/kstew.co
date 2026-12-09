import {
  CaseStudyColumn,
  CaseStudyHeroV2,
  CaseStudyMetaV2,
  CaseStudyNavV2,
  CaseStudyShellV2,
  CopyDecisionTableV2,
  v2BodyClassName,
  v2H2ClassName,
  v2ImageClassName,
  v2LinkClassName,
  v2ListClassName,
} from '../components/caseStudyV2';

const body = v2BodyClassName;
const h2 = v2H2ClassName;
const imgShadow = v2ImageClassName;
const list = v2ListClassName;
const linkClassName = v2LinkClassName;

export function ConversionGoalUpdates() {
  return (
    <CaseStudyShellV2>
      {(bandRef) => (
        <>
          <CaseStudyHeroV2
            bandRef={bandRef}
            title="Simplifying a migration for millions of Google Ads accounts"
            src="/images/case-studies/conversion-goal-updates/hero.png"
            alt="Review and save recommended Google Analytics 4 conversion settings in Google Ads"
            meta={
              <CaseStudyMetaV2
                company="Google, Google Ads"
                role="Senior Content Designer"
                team="UX Designers, Product Managers, Software Engineers, and Program Managers"
              />
            }
          />

          <CaseStudyColumn>
            <p className={body}>
              When Universal Analytics retired in favor of Google Analytics 4,
              advertisers across millions of Google Ads accounts had to switch
              their conversion goals, which tell automated bidding what to
              optimize for, without disrupting live campaigns.
            </p>
            <p className={`${body} mt-6`}>
              Running both platforms side by side created duplicate conversion
              actions. Advertisers who didn&apos;t clean them up risked bidding
              on inflated data and wasting spend; those who waited risked having
              too little history when legacy data stopped.
            </p>
            <p className={`${body} mt-6`}>
              I was accountable for the Google Ads content that moved
              advertisers to the new conversion actions with minimal disruption.
              My biggest contribution was a clear recommendation of the right
              changes for each account: advertisers could submit it as-is or
              adjust it, instead of changing every conversion by hand.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Set design principles for the migration</h2>
            <p className={`${body} mt-6`}>
              I drafted these principles for the team, drawing on earlier
              guidance about product migrations.
            </p>
            <ul className={`${list} mt-6`}>
              <li>
                Be upfront about potential changes—both positive and negative
              </li>
              <li>
                Automate where possible and break tasks into manageable steps
              </li>
              <li>
                Be honest about trade-offs, both the short-term pain and
                long-term benefits
              </li>
            </ul>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Renamed the task in advertisers&apos; words</h2>
          </CaseStudyColumn>

          <CaseStudyColumn
            wide
            caption="First iteration with content from my design partner."
          >
            <img
              src="/images/case-studies/conversion-goal-updates/image.png"
              alt="First iteration of conversion goal updates with design-partner content"
              loading="lazy"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              My partner&apos;s first headlines were technical and full of
              jargon. The PM mockups said &ldquo;Update your goals from
              Universal Analytics conversions to Google Analytics 4
              conversions.&rdquo; It was correct, but too complicated.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn
            wide
            caption="Second iteration outlining the exact tasks advertisers need to complete."
          >
            <img
              src="/images/case-studies/conversion-goal-updates/image-1.png"
              alt="Second iteration outlining the tasks advertisers need to complete"
              loading="lazy"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              In later iterations, I reframed the task as a
              &ldquo;switch.&rdquo; Research from the broader Universal
              Analytics migration backed this up: advertisers already understood
              &ldquo;switching&rdquo; as how they&apos;d move to new features.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/conversion-goal-updates/image-2.png"
              alt="Switch to Google Analytics 4 conversions review screen"
              loading="lazy"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <CopyDecisionTableV2
              title="Weighed three headline options"
              rows={[
                {
                  copy: 'Update your goals from Universal Analytics conversions to Google Analytics 4 conversions',
                  status: 'Rejected',
                  decision:
                    'Way too much jargon; assumed advertisers knew the relationship between goals and conversions; overly detailed for a headline',
                },
                {
                  copy: 'Change your Universal Analytics conversions to Google Analytics 4 conversions',
                  status: 'Rejected',
                  decision:
                    'Redundant wording ("conversions to conversions"); unclear what type of change was needed',
                },
                {
                  copy: 'Switch to Google Analytics 4 conversions',
                  status: 'Final',
                  decision:
                    'Simple, clear action; focused on the action rather than details; switch matches mental model',
                },
              ]}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              Before launch, I cut redundant explanations. With help content
              teams, I closed knowledge gaps through tooltips and consolidated
              help articles. I also coordinated with content designers on the
              Google Analytics team, who wrote about the same migration from the
              other side.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>
              Replaced manual updates with an automated recommendation
            </h2>
            <p className={`${body} mt-6`}>
              Product management first wanted advertisers to update conversions
              by hand, with lots of information up front so they&apos;d feel
              confident. That meant four screens.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/conversion-goal-updates/image-4.png"
              alt="Early Google Ads summary view prompting advertisers to migrate conversion goals"
              loading="lazy"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              The hardest part was a table of every conversion, each with a
              &ldquo;Primary&rdquo;/&ldquo;Secondary&rdquo; dropdown. It looked
              thorough but was a mess.
            </p>
            <p className={`${body} mt-6`}>
              My first iteration replaced the dropdowns with clearer actions
              like &ldquo;Switch&rdquo; and &ldquo;Change to primary,&rdquo;
              carrying language from elsewhere in the flow.
            </p>
            <p className={`${body} mt-6`}>
              A PM ran roundtables with advertisers on this iteration. Clearer
              CTAs still left them deciding Primary vs. Secondary for every
              conversion.
            </p>
            <p className={`${body} mt-6`}>
              In roundtables they stalled — more labeled choices didn&apos;t
              make them more sure.
            </p>
            <p className={`${body} mt-6`}>
              Using what we heard, I stopped asking them to change conversions
              row by row. The rule was simple: old conversions become secondary,
              new ones become primary. Content&apos;s job shifted from
              &ldquo;pick an action&rdquo; to &ldquo;does this look
              right?&rdquo;
            </p>
            <p className={`${body} mt-6`}>
              I mocked a two-column review: current settings next to recommended
              changes, so advertisers could see what would change before
              committing.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <CopyDecisionTableV2
              copyColumnLabel="Action or CTA"
              rows={[
                {
                  copy: 'Dropdown',
                  status: 'Rejected',
                  decision:
                    'Generic dropdown to change "Primary" to "Secondary" didn\'t provide enough context about what advertisers were actually changing. Felt too vague for such a critical migration task.',
                },
                {
                  copy: (
                    <>
                      &ldquo;Switch,&rdquo; &ldquo;Change to secondary,&rdquo;
                      and &ldquo;Change to primary&rdquo;
                    </>
                  ),
                  status: 'Rejected',
                  decision:
                    'Clearer action labels still left a row-by-row Primary/Secondary decision. Advertisers stalled; more options didn\'t mean more confidence.',
                },
                {
                  copy: '\u201cSave\u201d',
                  status: 'Final',
                  decision:
                    'Automated recommendations with review language. Advertisers saw what would change, then approved—instead of flipping each setting themselves.',
                },
              ]}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              After engineering confirmed this was possible, I spotted a gap
              outside our team&apos;s typical scope: we were asking people to
              approve changes without seeing their impact. That broke our
              principle of being honest about trade-offs.
            </p>
            <p className={`${body} mt-6`}>
              I mocked up how to show performance changes on the review page,
              and my design partner and I presented it to product and
              engineering.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/conversion-goal-updates/image-3.png"
              alt="Performance impact mockups showing forecasted changes to biddable conversions"
              loading="lazy"
              className="my-10 md:my-12 box-border block h-auto w-full max-w-full rounded-2xl bg-white p-8 shadow-[0px_8px_16px_rgba(19,27,61,0.12)] first:mt-0 last:mb-0 md:p-16"
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              I proposed moving these warnings earlier in the flow. Since we
              were now generating recommendations automatically, I suggested we
              also calculate and show the performance impact before advertisers
              made any decisions. Engineering confirmed it was possible.
            </p>
            <p className={`${body} mt-6`}>
              I kept the impact labels plain and neutral, like
              &ldquo;Conversions Down 10.9%,&rdquo; because the same message had
              to work across many accounts, whether their numbers went up or
              down.
            </p>
            <p className={`${body} mt-6`}>
              I kept asking myself: why were we expecting people to do this one
              hard thing by hand when we could automate it?
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/conversion-goal-updates/recommendation.png"
              alt="Final Google Ads summary notification to switch to Google Analytics 4 conversions"
              loading="lazy"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              Instead of a table of manual updates, advertisers got a
              recommendation they could check and approve. Same transparency,
              far less work at the moment of change.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Pushed back on fear-based copy</h2>
            <p className={`${body} mt-6`}>
              The notification and sub-header copy mattered as much as the
              flow. They had to create urgency without fear, in a tone that
              matched how advertisers think.
            </p>
            <p className={`${body} mt-6`}>
              The fear-based copy came from my design partner and some of the
              PMs. I showed them that people don&apos;t respond well to that
              kind of messaging, and made the case for a positive tone that
              still explained the consequences neutrally.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <CopyDecisionTableV2
              title="Rewrote the notification to prompt action"
              rows={[
                {
                  copy: 'Failing to migrate to Google Analytics 4 will leave your campaigns vulnerable to inaccurate data, ineffective bidding and lost revenue opportunities.',
                  status: 'Rejected',
                  decision:
                    'Fear-based messaging that focused on negatives; could create anxiety rather than motivation to act',
                },
                {
                  copy: 'Migrating to Google Analytics 4 ensures your campaigns remain functional and your data stays accurate as Universal Analytics phases out.',
                  status: 'Rejected',
                  decision:
                    "Vague messaging without clear urgency; didn't specify timeline or actionable next steps",
                },
                {
                  copy:
                    'Switch to Google Analytics 4 conversions. Make the changes now to ensure you have enough historical data when Universal Analytics stops collecting data on July 1, 2024.',
                  status: 'Final',
                  decision:
                    'Clear call-to-action with specific deadline; emphasizes proactive benefit (historical data) rather than fear; includes concrete date for urgency',
                },
              ]}
            />
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <CopyDecisionTableV2
              title="Clarified the sub-header to set expectations"
              rows={[
                {
                  copy: 'Universal Analytics (360) will cease data collection on July 1, 2024 and Universal Analytics on July 1, 2024. You will need to migrate your primary conversions from the legacy Universal Analytics to the new Google Analytics 4. Your primary conversion actions for automated bidding from Universal Analytics will be superseded by Google Analytics 4 conversions. After you save these changes, you should expect potential performance fluctuations over 2 to 3 learning cycles.',
                  status: 'Rejected',
                  decision:
                    'Too technical and lengthy; mixed terminology between different analytics platforms; unclear timeline expectations',
                },
                {
                  copy:
                    "Since Universal Analytics will stop collecting data in July 2024, we've recommended new conversion optimization settings. Your primary conversion actions for bid optimization from Universal Analytics will be replaced with ones from Google Analytics 4. After saving, you may see temporary performance changes as the system learns for 1–2 weeks.",
                  status: 'Final',
                  decision:
                    'Clear, concise messaging; consistent platform naming; specific timeline that advertiser can understand; positions change as helpful recommendation.',
                },
              ]}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Learned to plan for the whole migration</h2>
            <p className={`${body} mt-6`}>
              We cut four screens of manual updates down to one review-and-approve
              step. Content reframed the job from &ldquo;change every
              conversion&rdquo; to &ldquo;does this look right?&rdquo;
            </p>
            <p className={`${body} mt-6`}>
              After I rolled off, the wider migration was rocky. For advertisers
              who hadn&apos;t switched, Google&apos;s Setup Assistant (not the
              flow in this case study) automatically swapped the conversions
              used for bidding. Many were caught off guard, and{' '}
              <a
                href="https://searchengineland.com/google-ads-apologises-automatic-migration-confusion-432072"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClassName}
              >
                Google publicly apologized
              </a>
              . Duplicate conversions and shifting counts could unsettle Smart
              Bidding.
            </p>
            <p className={`${body} mt-6`}>Looking back, here&apos;s what I&apos;d change:</p>
            <ul className={`${list} mt-6`}>
              <li>
                <strong className="font-semibold text-ink">
                  Explain why conversion counts change.
                </strong>{' '}
                Google Analytics 4 counts conversions differently than Universal
                Analytics. Saying so up front would have prepared advertisers
                before their numbers moved.
              </li>
              <li>
                <strong className="font-semibold text-ink">
                  Make automatic conversion swaps impossible to miss.
                </strong>{' '}
                Advertisers were notified and could opt out, but many missed it.
                I&apos;d push for prominent notice in Google Ads before any swap,
                with a clear path to switch manually.
              </li>
              <li>
                <strong className="font-semibold text-ink">
                  Set expectations for reporting delays.
                </strong>{' '}
                <a
                  href="https://support.google.com/analytics/answer/11198161"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClassName}
                >
                  Google Analytics 4 takes 24–48 hours to process data
                </a>
                . Saying so would have kept advertisers from thinking their
                conversions had stopped.
              </li>
            </ul>
          </CaseStudyColumn>

          <CaseStudyNavV2 slug="simplifying-a-migration-for-millions-of-google-ads-accounts" />
        </>
      )}
    </CaseStudyShellV2>
  );
}
