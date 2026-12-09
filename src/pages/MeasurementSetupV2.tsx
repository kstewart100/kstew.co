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
  v2ListClassName,
  v2OrderedListClassName,
} from '../components/caseStudyV2';

const body = v2BodyClassName;
const h2 = v2H2ClassName;
const imgShadow = v2ImageClassName;
const list = v2ListClassName;
const orderedList = v2OrderedListClassName;

/** V2 Measurement Setup case study. */
export function MeasurementSetupV2() {
  return (
    <CaseStudyShellV2>
      {(bandRef) => (
        <>
          <CaseStudyHeroV2
            bandRef={bandRef}
            title="Getting 25% more advertisers through a step many skip"
            src="/images/case-studies/measurement-setup/image.png"
            alt="Google Ads new campaign screen with measurement setup steps"
            caption="The language guides advertisers through setup in clear, plain terms."
            meta={
              <CaseStudyMetaV2
                company="Google, Google Ads"
                role="Senior Content Designer"
                team="UX Designers, PMs, Engineers, and Program Managers"
              />
            }
          />

          <CaseStudyColumn>
            <p className={body}>
              Conversion measurement is the backbone of Google Ads&apos;
              automated bidding—yet more than a quarter of advertisers
              historically launched without it. The legacy setup was buried in
              the flow, and its dense technical jargon hid why the step was
              worth finishing. First-time advertisers skipped it, leaving
              automated bidding without the conversion data it needs and
              driving early churn.
            </p>
            <p className={`${body} mt-6`}>
              I elevated measurement setup into a prominent onboarding step,
              translating tag instructions written for developers into
              outcome-driven headlines and clear, sequential guidance for
              non-technical users. These content and structure changes drove a
              ~25% lift in setup completion, improving automated bidding
              performance and contributing multi-million-dollar downstream
              revenue at Google Ads scale.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Aligned three areas on one point of view</h2>
            <p className={`${body} mt-6`}>
              From my working team, I aligned three other areas on the new
              wording while the design work moved forward. Those teams,
              especially their PMs, had worked independently, so no one owned a
              single point of view.
            </p>
            <ol className={`${orderedList} mt-6`}>
              <li>
                Called a meeting of the content designers to agree on one
                direction
              </li>
              <li>Documented where the content differed</li>
              <li>Co-drafted the updates together</li>
              <li>Took one point of view to design, then other partners</li>
            </ol>
            <p className={`${body} mt-6`}>
              The biggest change was renaming &ldquo;conversion
              tracking&rdquo; to &ldquo;conversion measurement.&rdquo; Content
              design had long preferred &ldquo;measurement,&rdquo; since
              &ldquo;tracking&rdquo; carries negative associations, but PM and
              engineering saw &ldquo;tracking&rdquo; as more technically
              correct. Arriving aligned let us steer the team to
              &ldquo;measurement,&rdquo; which speaks to the payoff in plain
              terms.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Set three principles for the setup flow</h2>
            <ul className={`${list} mt-6`}>
              <li>
                <strong>Simplify and hide details.</strong> Progressive
                disclosure: reveal detail when people need it.
              </li>
              <li>
                <strong>Do the work for them.</strong> Remove steps and
                decisions the advertiser doesn&apos;t need to make.
              </li>
              <li>
                <strong>Assume they&apos;re new.</strong> Write for someone who
                has never set up measurement.
              </li>
            </ul>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Cut the page down to the right details</h2>
            <p className={`${body} mt-6`}>
              My first pass deliberately brought in all the existing product
              content, which had known comprehension issues and wasn&apos;t
              consistent. Using the product&apos;s own words, it showed partners
              where the language fell short of our standards, without leading
              with a hard critique.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/measurement-setup/image-1.png"
              alt="First pass of measurement setup with dense existing product content"
              loading="lazy"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              In my next exploration, I added a celebratory message to recognize
              the work advertisers had just done, a common pattern in first-time
              experiences. It also led into the next screen, which confirmed the
              campaign was published. But a researcher shared artifacts showing
              that advertisers were frustrated with how their campaigns launched,
              and that some product content was misleading. That exposed the
              flaw in my message: it implied campaigns had already launched, so I
              rethought it.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/measurement-setup/image-2.png"
              alt="Celebratory messaging exploration for campaign setup"
              loading="lazy"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              The final headline, &ldquo;Your ads will go live after a
              review,&rdquo; kept the sense of progress but set an honest
              expectation: every ad is reviewed first, which takes 1–2 business
              days. Together, we decided how much information each remaining
              step needed.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/measurement-setup/image-3.png"
              alt="Final measurement setup screen with ads review headline"
              loading="lazy"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Used words advertisers already responded to</h2>
            <p className={`${body} mt-6`}>
              Prior research showed which terms advertisers associated with each
              capability, though little of it tested exact strings. We combined
              that survey data with content design best practices, the
              team&apos;s shared judgment, and a close look at how each
              capability works technically, and chose &ldquo;Set up&rdquo; and
              &ldquo;Get event snippet.&rdquo; Both told advertisers what to do
              next.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <img
              src="/images/case-studies/measurement-setup/image-4.png"
              alt="CTA variations for Google tags and event snippets"
              loading="lazy"
              className={imgShadow}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <p className={body}>
              Though no one had asked me to, I explored how these were written
              elsewhere and found inconsistent content patterns for Google tags
              and event snippets in Google Ads.
            </p>
            <p className={`${body} mt-6`}>
              The CTAs didn&apos;t move the completion rate on their own, but
              they kept advertisers moving through setup.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Paired each step with why it matters</h2>
            <p className={`${body} mt-6`}>
              Two questions guided the setup copy: what does the advertiser need
              to know to act, and why should they care?
            </p>
            <p className={`${body} mt-6`}>
              For tags and snippets, the &ldquo;why&rdquo; was simple: without
              them, campaigns wouldn&apos;t show results. So each step said what
              to do and why it mattered. I also wrote the error states for this
              flow, not just the happy path.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <CopyDecisionTableV2
              rows={[
                {
                  copy: (
                    <>
                      <strong>Install your Google tag</strong>
                      <br />
                      The global site tag works in unison with another piece of
                      code, an event snippet, to track your conversions. To
                      streamline your experience with using this website code
                      across products, you can use the global site tag to track
                      your conversions. This tag should be installed on every
                      page of your website. Learn more about tags
                    </>
                  ),
                  status: 'Rejected',
                  decision:
                    'Too wordy and repetitive; confusing explanation of relationship between global tag and event snippets',
                },
                {
                  copy: (
                    <>
                      <strong>Your tag</strong>
                      <br />
                      Works with your Google Tag to track conversions. Create
                      your Google Tag first to get this code.
                    </>
                  ),
                  status: 'Rejected',
                  decision:
                    'Too brief and vague; inconsistent terminology (Google Tag vs Your Tag); unclear purpose',
                },
                {
                  copy: (
                    <>
                      <strong>Activate measurement with a Google tag</strong>
                      <br />
                      A Google tag allows you to measure activity on your
                      website. You need to do this before individual event
                      snippets can start measuring conversions.
                    </>
                  ),
                  status: 'Final',
                  decision:
                    'Clear, concise explanation of purpose; establishes proper sequence (Google tag before event snippets); action-oriented language',
                },
              ]}
            />
          </CaseStudyColumn>

          <CaseStudyColumn wide>
            <CopyDecisionTableV2
              rows={[
                {
                  copy: (
                    <>
                      <strong>Event tracking</strong> — Works with your Google
                      Tag to track conversions. Create your Google Tag first to
                      get this code.
                    </>
                  ),
                  status: 'Rejected',
                  decision:
                    'Too technical and assumes prior knowledge; unclear relationship between Google Tag and event snippets',
                },
                {
                  copy: (
                    <>
                      <strong>Install your event snippets</strong> — Adding a
                      Google Ads event snippet ensures precise tracking of user
                      actions, such as form submissions or purchases, by firing
                      a JavaScript code when these events occur. This data is
                      sent to Google Ads for conversion tracking, enabling you
                      to attribute actions to campaigns, optimize bids, and use
                      features like Smart Bidding.
                    </>
                  ),
                  status: 'Rejected',
                  decision:
                    'Overly technical explanation that overwhelmed some; too much detail for initial setup step',
                },
                {
                  copy: (
                    <>
                      <strong>
                        Measure each conversion with an event snippet
                      </strong>{' '}
                      — Event snippets measure and help optimize your
                      campaign&apos;s performance based on your website
                      conversion goals. You need to set up an event snippet for
                      each conversion.
                    </>
                  ),
                  status: 'Final',
                  decision:
                    'Strikes balance between clarity and completeness; explains purpose without technical jargon; actionable next step',
                },
              ]}
            />
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>Got 25% more advertisers through setup</h2>
            <p className={`${body} mt-6`}>
              Moving measurement setup into onboarding and rewriting it in plain
              language lifted setup completion by about 25%, so more advertisers
              launch with the conversion data automated bidding depends on. The
              work also set standards that outlast the project: &ldquo;conversion
              measurement&rdquo; replaced &ldquo;conversion tracking,&rdquo; and
              the CTAs became the pattern for how these actions are written.
            </p>
            <p className={`${body} mt-6`}>
              <strong>Reuse.</strong> We updated the style guides and sent
              content updates to engineering directly in Figma.
            </p>
          </CaseStudyColumn>

          <CaseStudyColumn>
            <h2 className={h2}>
              Learned to test every line against a first-time reader
            </h2>
            <p className={`${body} mt-6`}>
              The test I still use is simple: would this help someone who&apos;s
              never done this before? It settled what stayed on the page, and it
              settled debates: it&apos;s why &ldquo;measurement&rdquo; beat the
              more technically precise &ldquo;tracking,&rdquo; and why a familiar
              celebration pattern gave way to an honest expectation.
            </p>
          </CaseStudyColumn>

          <CaseStudyNavV2 slug="getting-25-percent-more-advertisers-through-a-step-many-skip" />
        </>
      )}
    </CaseStudyShellV2>
  );
}
