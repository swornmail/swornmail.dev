import {
  Masthead,
  DocShell,
  Footer,
  Table,
  C,
  H2,
  H3,
  LEDE,
  LINK,
  NOTE,
  NOTE_FLAG,
  PROSE,
  LABEL,
  CAPTION,
  ArticleSchema,
  pageMetadata,
} from "../site-chrome";
import type { Metadata } from "next";

// Single source for this page's title and description: `metadata` and the
// TechArticle schema both read it, so they cannot drift apart.
const PAGE = {
  path: "/implementations/",
  title: "Implementations | SwornMail documentation",
  description:
    "Go reference and CLI, independent Rust verifier, Postfix milter, rspamd module, and the conformance vectors they share.",
};

export const metadata: Metadata = pageMetadata(PAGE);

export default function Implementations() {
  return (
    <>
      <ArticleSchema {...PAGE} />
      <a
        href="#main"
        className="absolute left-[-9999px] z-10 bg-accent px-4 py-[0.6rem] text-white focus:left-0 focus:top-0"
      >
        Skip to content
      </a>
      <Masthead />
      <DocShell current="/implementations/">
        <p className={LABEL}>Implementations</p>
        <h1 className="mb-4 text-[2rem] font-semibold leading-tight tracking-[-0.015em]">
          Libraries and integrations
        </h1>
        <p className={LEDE}>
          All Apache-2.0, all written by the protocol author. Two independent
          verifiers exist specifically so the wire format is pinned by agreement
          rather than by one codebase&rsquo;s habits.
        </p>

        <Table head={["What", "Language", "Where"]}>
          <tr>
            <th scope="row">Reference library, CLI, milter</th>
            <td>Go</td>
            <td>
              <a href="https://github.com/swornmail/swornmail-go" className={LINK}>
                swornmail/swornmail-go
              </a>
            </td>
          </tr>
          <tr>
            <th scope="row">Independent verifier</th>
            <td>Rust</td>
            <td>
              <a href="https://github.com/swornmail/swornmail" className={LINK}>
                swornmail/swornmail
              </a>{" "}
              ·{" "}
              <a href="https://crates.io/crates/swornmail" className={LINK}>
                crates.io
              </a>
            </td>
          </tr>
          <tr>
            <th scope="row">rspamd module</th>
            <td>Lua</td>
            <td>
              <a
                href="https://github.com/swornmail/rspamd-swornmail"
                className={LINK}
              >
                swornmail/rspamd-swornmail
              </a>
            </td>
          </tr>
          <tr>
            <th scope="row">Draft, threat model, vectors</th>
            <td>n/a</td>
            <td>
              <a href="https://github.com/swornmail/spec" className={LINK}>
                swornmail/spec
              </a>
            </td>
          </tr>
        </Table>

        <h2 className={H2} id="go">
          Go: reference implementation
        </h2>
        <pre className="code-block my-4">
          <code>
            <span className="tok-c">$</span> go get
            github.com/swornmail/swornmail-go{"\n"}
            <span className="tok-c">$</span> go install
            github.com/swornmail/swornmail-go/cmd/sworn@latest
          </code>
        </pre>
        <p className={PROSE}>
          A receiver verifying Mode 2 tokens against live DNS uses the staged
          API, which enforces the protocol&rsquo;s check order: every local
          check before any DNS, and the policy before the key.
        </p>
        <pre className="code-block my-4">
          <code>
            <span className="tok-c">{"// lookupTXT returns the one v=SWORN1 record at name."}</span>
            {"\n"}
            {"func verify(token []byte, source netip.Addr, now time.Time,\n"}
            {"    lookupTXT func(name string) (string, error)) (sworn.Result, error) {\n"}
            {"\n"}
            {"    pending, err := sworn.PrepareVerification(token, source, now) "}
            <span className="tok-c">{"// no DNS"}</span>
            {"\n"}
            {"    if err != nil {\n"}
            {"        return sworn.Result{}, err "}
            <span className="tok-c">{"// pending is nil; no lookup follows"}</span>
            {"\n"}
            {"    }\n"}
            {"\n"}
            {"    txt, err := lookupTXT(\"_prefixes._sworn.\" + pending.Operator())\n"}
            {"    if err != nil {\n"}
            {"        return sworn.Result{}, err\n"}
            {"    }\n"}
            {"    policy, err := sworn.ParsePolicyRecord(txt)\n"}
            {"    if err != nil {\n"}
            {"        return sworn.Result{}, err\n"}
            {"    }\n"}
            {"    authorized, err := pending.Authorize(policy)\n"}
            {"    if err != nil {\n"}
            {"        return sworn.Result{}, err "}
            <span className="tok-c">{"// not authorised; the key is never fetched"}</span>
            {"\n"}
            {"    }\n"}
            {"\n"}
            {"    txt, err = lookupTXT(pending.Selector() + \"._sworn.\" + pending.Operator())\n"}
            {"    if err != nil {\n"}
            {"        return sworn.Result{}, err\n"}
            {"    }\n"}
            {"    key, err := sworn.ParseRecord(txt)\n"}
            {"    if err != nil {\n"}
            {"        return sworn.Result{}, err\n"}
            {"    }\n"}
            {"    result, err := authorized.VerifySignature(key.PublicKey)\n"}
            {"    if errors.Is(err, sworn.ErrTestingMode) {\n"}
            {"        "}
            <span className="tok-c">{"// Every check passed, but the operator publishes t=y. Report"}</span>
            {"\n"}
            {"        "}
            <span className="tok-c">{"// sworn=none policy.testing=y policy.wouldbe=pass; score nothing."}</span>
            {"\n"}
            {"        return result, err\n"}
            {"    }\n"}
            {"    if err != nil {\n"}
            {"        return sworn.Result{}, err\n"}
            {"    }\n"}
            {"    return result, nil "}
            <span className="tok-c">{"// pass: key reputation on result.ObservedUnit"}</span>
            {"\n"}
            {"}"}
          </code>
        </pre>
        <p className={PROSE}>
          <C>lookupTXT</C> is yours to write, and the result depends on what
          it does. Query the name as absolute, with a trailing dot, so the
          resolver&rsquo;s search list is not tried: it can turn a lookup
          failure into a name that does not exist. Count the TXT records at the name that begin with{" "}
          <C>v=SWORN1</C>: none is <C>none</C>, and more than one is a{" "}
          <C>permerror</C>, never a choice between them. A name that does not
          exist, or has no TXT records, is <C>none</C>; any other lookup
          failure is <C>temperror</C>. One mapping is left to the caller: a
          key record whose <C>k=</C> names an algorithm you do not implement, which{" "}
          <C>sworn.ParseRecord</C> reports as{" "}
          <C>sworn.ErrRecordAlgorithm</C>, is <C>none</C>, not a malformed
          record.
        </p>
        <p className={`${PROSE} mt-4`}>
          Each stage returns on error, and that is not optional. A token that
          fails a local check leaves <C>pending</C> nil, so there is nothing to
          authorise and no name to look up. A token the policy does not
          authorise must stop before the key lookup. A failed lookup or an
          unparseable record is an error of its own: map a temporary DNS
          failure to <C>temperror</C>, never to <C>none</C>.
        </p>
        <p className={`${PROSE} mt-4`}>
          Key reputation on <C>result.ObservedUnit</C>, not{" "}
          <C>result.Unit</C>. An operator in testing mode comes back as{" "}
          <C>sworn.ErrTestingMode</C> rather than a nil error, so{" "}
          <C>err == nil</C> can never mean pass for an operator publishing{" "}
          <C>t=y</C>. <C>sworn.Verify</C> is the no-I/O helper for when both
          records are already in hand, and it requires the policy.{" "}
          <C>sworn.VerifySignatureOnly</C> exists for conformance tooling and
          must never be reported as a protocol pass.
        </p>
        <p className={`${PROSE} mt-4`}>
          <C>sworn/discover</C> runs Mode 1 discovery. The resolver is an
          interface, so both paths are testable without DNS and can be pointed
          at a validating resolver in production.
        </p>
        <p className={CAPTION}>
          Dependencies are deliberately few: <C>fxamacker/cbor</C>,{" "}
          <C>veraison/go-cose</C>, <C>filippo.io/edwards25519</C>, and{" "}
          <C>emersion/go-milter</C> for the milter.
          Otherwise standard library.
        </p>

        <h3 className={H3} id="milter">
          Postfix milter
        </h3>
        <p className={PROSE}>
          <C>cmd/sworn-milter</C> performs per-connection Mode 1 discovery and
          stamps <C>Authentication-Results</C> with both <C>policy.unit</C> and{" "}
          <C>policy.observed</C>. A testing-mode operator is reported as{" "}
          <C>sworn=none policy.testing=y policy.wouldbe=pass</C>, never as a
          pass. It strips inbound AR fields at the trust boundary, and it is{" "}
          <strong>strictly fail-open</strong>: it never rejects a message.
          Setup:{" "}
          <a href="/milter/" className={LINK}>
            receive with Postfix
          </a>
          .
        </p>
        <div className={NOTE_FLAG}>
          <p className={PROSE}>
            <strong>A milter cannot carry Mode 2.</strong> Milters see the SMTP
            conversation but cannot extend it: they cannot advertise an EHLO
            keyword or take a new SMTP verb. Mode 2 needs an MTA that speaks the extension, or a
            proxy in front.
          </p>
        </div>

        <h2 className={H2} id="rust">
          Rust: independent verifier
        </h2>
        <p className={PROSE}>
          Written from the draft, not ported from the Go code. An
          implementation derived from another implementation cannot detect
          that the draft is ambiguous. Writing this one independently surfaced
          three draft/implementation contradictions before the format was
          frozen.
        </p>
        <p className={`${PROSE} mt-4`}>
          From 0.2, <C>verify</C> takes the policy record as well as the key and
          returns an <C>Outcome</C>: an operator in testing mode is its own
          variant, so it cannot be read as a pass without noticing, and{" "}
          <C>Verified</C> carries <C>observed_unit</C> alongside{" "}
          <C>unit</C>. Use 0.2.5 or later: 0.1 predates policy authorisation, and
          earlier 0.2 releases read a CBOR bignum as an integer key.
        </p>

        <h2 className={H2} id="rspamd">
          Lua: rspamd module
        </h2>
        <p className={PROSE}>
          A self-contained rspamd module for Mode 1, informational by default
          and fail-open: every symbol scores zero until you give it weight. It
          reports testing-mode operators as <C>SWORN_TESTING</C> and emits both{" "}
          <C>policy.unit</C> and <C>policy.observed</C>. Its protocol logic
          makes no rspamd calls (the resolver is injected), so it runs under
          plain Lua and can be driven by the differential harness. Setup:{" "}
          <a href="/rspamd/" className={LINK}>
            receive with rspamd
          </a>
          .
        </p>

        {/* ------------------------------------------ conformance */}
        <h2 className={H2} id="conformance">
          Conformance
        </h2>
        <p className={PROSE}>
          The <C>-01</C> wire format is frozen: token bytes and the record
          format do not change, and published vector cases stay byte-identical
          as new ones are added. Within <C>-01</C>, what verifiers accept has
          been corrected, for example where two implementations read the same
          record differently (see the{" "}
          <a
            href="https://github.com/swornmail/spec/blob/main/CHANGELOG.md"
            className={LINK}
          >
            spec changelog
          </a>
          ).
        </p>

        <h3 className={H3} id="vectors">
          Test vectors
        </h3>
        <p className={PROSE}>
          123 vectors (74 token, 39 record and 10 policy-authorisation cases),
          published at{" "}
          <a
            href="https://github.com/swornmail/spec/tree/main/test-vectors"
            className={LINK}
          >
            spec/test-vectors
          </a>
          . They are authored <em>from the draft</em>, never derived from an
          implementation: a vector generated by the code it is meant to check
          certifies nothing. An earlier round of vectors was circular in exactly
          that way, and rebuilding them found real defects.
        </p>

        <h3 className={H3} id="differentials">
          Differential harnesses
        </h3>
        <p className={PROSE}>
          Two harnesses generate adversarial corpora and run two implementations
          over them, comparing results:
        </p>
        <pre className="code-block my-4">
          <code>
            <span className="tok-c"># tokens: Go vs Rust</span>
            {"\n"}
            <span className="tok-c">$</span> go run ./cmd/difftest --rust
            ../swornmail/target/debug/difftest{"\n\n"}
            <span className="tok-c"># records: Go vs Lua</span>
            {"\n"}
            <span className="tok-c">$</span> go run ./cmd/recorddiff --arm
            ../rspamd-swornmail/test/difftest.sh
          </code>
        </pre>
        <p className={PROSE}>
          Both report <strong>zero divergences</strong>. The token corpus size
          is a parameter: <C>--fuzz</C> defaults to 3000, which gives 3,155
          cases, so you can reproduce the figure. The record corpus is fixed at
          266 cases: 243 policy records and 23 source-eligibility checks. Run
          the token harness larger and the divergence count should stay at
          zero. If it does not, please report it as a bug.
        </p>
        <div className={NOTE}>
          <p className={PROSE}>
            Both harnesses expect the repositories to be siblings on disk. Clone
            them into one directory.
          </p>
        </div>

        <h2 className={H2} id="writing-one">
          Writing your own
        </h2>
        <p className={PROSE}>
          Start from{" "}
          <a href="https://github.com/swornmail/spec" className={LINK}>
            the draft
          </a>
          , not from this site and not from an existing implementation. Then run
          the vectors. If you disagree with a vector, please open an issue.
          Either the draft is ambiguous or the vector is wrong, and both are
          defects to fix before anyone else hits them.
        </p>
      </DocShell>
      <Footer />
    </>
  );
}
