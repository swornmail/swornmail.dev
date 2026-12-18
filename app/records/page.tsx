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
  path: "/records/",
  title: "DNS records | SwornMail documentation",
  description:
    "The SwornMail key record and policy record: every tag, whether it is required, and what makes a record malformed.",
};

export const metadata: Metadata = pageMetadata(PAGE);

export default function Records() {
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
      <DocShell current="/records/">
        <p className={LABEL}>Reference</p>
        <h1 className="mb-4 text-[2rem] font-semibold leading-tight tracking-[-0.015em]">
          DNS records
        </h1>
        <p className={LEDE}>
          An operator publishes two kinds of record: one <strong>key record</strong>{" "}
          per selector, and one <strong>policy record</strong> for the operator.
          Both are TXT records under the <C>_sworn</C> label.
        </p>

        <div className={NOTE}>
          <p className={PROSE}>
            You do not have to hand-write these. <C>sworn genrecord</C> emits
            both, in zone-file and DNS-panel form, and validates every rule on
            this page before printing anything. See{" "}
            <a href="/deploy/" className={LINK}>
              Deploy as an operator
            </a>
            . To generate them without installing anything, or to check a
            record you already published, use the{" "}
            <a href="https://swornmail.com/records/" className={LINK}>
              records tool
            </a>
            ; it runs in your browser and sends nothing anywhere.
          </p>
        </div>

        {/* ------------------------------------------------ key record */}
        <h2 className={H2} id="key">
          Key record
        </h2>
        <p className={PROSE}>
          Published at a QNAME carrying the selector, so each fetch returns
          exactly one key and rotation never bloats a response.
        </p>
        <pre className="code-block my-4">
          <code>
            2026a._sworn.mailer.example.com. IN TXT{"\n"}
            {"    "}
            <span className="tok-k">
              &quot;v=SWORN1; k=ed25519; pk=&lt;base64&gt;&quot;
            </span>
          </code>
        </pre>

        <Table head={["Tag", "Required", "Meaning"]}>
          <tr>
            <th scope="row">
              <C>v</C>
            </th>
            <td>Required, must be first</td>
            <td>
              Version. Always <C>SWORN1</C>.
            </td>
          </tr>
          <tr>
            <th scope="row">
              <C>k</C>
            </th>
            <td>Required</td>
            <td>
              Algorithm identifier from the SwornMail Algorithm Registry. Initial
              entry: <C>ed25519</C>.
            </td>
          </tr>
          <tr>
            <th scope="row">
              <C>pk</C>
            </th>
            <td>Required</td>
            <td>
              Public key, base64 with padding (RFC 4648 §4).
            </td>
          </tr>
        </Table>
        <p className={CAPTION}>
          The selector appears only in the QNAME. There is no <C>s=</C> tag.
        </p>
        <p className={PROSE}>
          The reference parsers and the published record vectors hold{" "}
          <C>pk</C> to more than its encoding. For <C>k=ed25519</C> the value must be all of these, or
          the record is malformed:
        </p>
        <ul className={`${PROSE} mt-4 list-disc space-y-2 pl-[1.1rem]`}>
          <li>
            <strong>Canonical base64.</strong> The standard alphabet, with
            padding, and with the unused bits of the last character set to
            zero. Each sequence of 32 octets then has exactly one accepted
            spelling; a value that differs only in those bits is rejected, not
            read as the same octets.
          </li>
          <li>
            <strong>Exactly 32 octets</strong> once decoded.
          </li>
          <li>
            <strong>An Ed25519 point.</strong> The 32 octets must decode as a
            point on the curve. Octets that do not are not a key, and the
            record is malformed instead of being a key that fails every
            signature. This is a looser test than canonical point encoding.
            The published vectors accept two encodings that RFC 8032 section
            5.1.3 rejects: a <C>y</C> coordinate that is not reduced (
            <C>p + 3</C>), and <C>x = 0</C> with the sign bit set. One
            point can therefore have more than one accepted 32-octet encoding, though
            each encoding has only one base64 spelling.
          </li>
        </ul>
        <p className={`${CAPTION} mt-4`}>
          A key that does decode but has small order is a different case: the
          record parses, and{" "}
          <a href="/verify/#mode2" className={LINK}>
            every signature under it fails
          </a>
          .
        </p>

        <div className={NOTE_FLAG}>
          <p className={PROSE}>
            <strong>Keys must be dedicated to SwornMail.</strong> A key
            published in a <C>_sworn</C> record must not be reused for any other
            protocol. The token&rsquo;s content-type binding provides additional
            domain separation for signatures.
          </p>
        </div>

        <h3 className={H3} id="unknown-algorithm">
          An algorithm you do not implement is <C>none</C>, never <C>fail</C>
        </h3>
        <p className={PROSE}>
          A record whose <C>k=</C> names an algorithm the verifier does not
          implement must yield <C>sworn=none</C>. This is what lets an operator
          publish a future-algorithm selector alongside a current one without
          being penalised by older verifiers.
        </p>

        {/* ------------------------------------------------ policy record */}
        <h2 className={H2} id="policy">
          Policy record
        </h2>
        <p className={PROSE}>
          Published once per operator. It enumerates the attested prefixes,
          which are used for Mode 1 discovery, Mode 2 authorisation and
          third-party audit, and carries the operator-wide policy tags.
        </p>
        <pre className="code-block my-4">
          <code>
            _prefixes._sworn.mailer.example.com. IN TXT{"\n"}
            {"    "}
            <span className="tok-k">
              &quot;v=SWORN1; p=2001:db8:f00::/48,2620:12a:8000::/48; u=64&quot;
            </span>
          </code>
        </pre>

        <Table head={["Tag", "Required", "Meaning"]}>
          <tr>
            <th scope="row">
              <C>v</C>
            </th>
            <td>Required, must be first</td>
            <td>
              Version. Always <C>SWORN1</C>.
            </td>
          </tr>
          <tr>
            <th scope="row">
              <C>p</C>
            </th>
            <td>Optional, but without it nothing is attested</td>
            <td>
              Comma-separated attested prefixes, each meeting the{" "}
              <a href="#constraints" className={LINK}>
                prefix constraints
              </a>
              . At most 64; verifiers ignore anything beyond the 64th. The same
              list authorises prefixes in both modes, so a policy with no{" "}
              <C>p</C> authorises no Mode 2 token.
            </td>
          </tr>
          <tr>
            <th scope="row">
              <C>u</C>
            </th>
            <td>
              Optional, default <C>64</C>
            </td>
            <td>
              Reputation unit: the prefix length you ask receivers to aggregate
              at. It must be no shorter than every prefix in <C>p</C> and no
              longer than 64. With only /48s in <C>p</C>, that is anything from 48 to 64. A
              value outside that range makes the record{" "}
              <strong>malformed</strong> rather than being silently clamped, so
              you see the error instead of getting different behaviour
              than you asked for. Every Mode 2 token you issue must carry this
              same unit; an operator needing several granularities uses a
              separate operator domain for each.
            </td>
          </tr>
          <tr>
            <th scope="row">
              <C>t</C>
            </th>
            <td>Optional</td>
            <td>
              Colon-separated flags. <C>y</C> means{" "}
              <a href="#testing" className={LINK}>
                testing mode
              </a>
              . Unknown flags are ignored.
            </td>
          </tr>
          <tr>
            <th scope="row">
              <C>rua</C>
            </th>
            <td>Optional</td>
            <td>
              Aggregate report destination. Only an ASCII{" "}
              <C>mailto:&lt;local-part&gt;@&lt;domain&gt;</C> is valid, with a
              dot-atom local part and an A-label domain: no quoted local part,
              whitespace, URI parameters, commas or additional recipients. See{" "}
              <a href="#reports" className={LINK}>
                aggregate reports
              </a>
              .
            </td>
          </tr>
        </Table>
        <p className={CAPTION}>
          <C>u</C>, <C>t</C> and <C>rua</C> apply to both deployment modes.{" "}
          <C>u</C> is a request: receivers scope consequences to the connecting
          address&rsquo;s /64 unless they hold independent evidence of wider
          control (see{" "}
          <a href="/verify/#on-pass" className={LINK}>
            reputation semantics
          </a>
          ).
        </p>

        <h3 className={H3} id="accountability">
          Publishing a prefix means answering for all of it
        </h3>
        <p className={PROSE}>
          Enumerating a prefix in <C>p=</C> is an unconditional acceptance of
          accountability for every address inside it, including sub-allocations
          whose reverse DNS you have delegated to someone else. If you delegate
          reverse DNS for part of a range, enumerate only the sub-prefixes you
          operate directly.
        </p>

        {/* ------------------------------------------------ testing */}
        <h2 className={H2} id="testing">
          Testing mode
        </h2>
        <p className={PROSE}>
          Publish <C>t=y</C> and, when every check would otherwise pass,
          receivers report{" "}
          <C>sworn=none policy.testing=y policy.wouldbe=pass</C> instead of{" "}
          <C>pass</C>; a failure is still reported as a failure. You stake no
          reputation in either direction, for credit or for blame, and can
          watch how your traffic would be classified before accepting
          accountability for anything.
        </p>
        <div className={NOTE_FLAG}>
          <p className={PROSE}>
            <strong>Reporting it as a pass is a conformance bug.</strong> A
            testing-mode operator reported as <C>sworn=pass</C> would let a
            receiver mistake a testing deployment for a committed one, and
            testing mode would no longer be safe to try. The reference
            implementations treat it as a bug.
          </p>
        </div>
        <p className={PROSE}>
          <C>sworn genrecord</C> publishes <C>t=y</C> <em>by default</em>. You
          leave testing mode deliberately, by re-running with{" "}
          <C>--testing=false</C>.
        </p>

        {/* ------------------------------------------------ reports */}
        <h2 className={H2} id="reports">
          Aggregate reports
        </h2>
        <p className={PROSE}>
          A <C>rua=</C> tag asks receivers for aggregate feedback, in the spirit
          of DMARC reports. If the mailbox&rsquo;s domain is not your operator
          domain or a subdomain of it, a receiver sends nothing until that
          domain consents by publishing a TXT record containing{" "}
          <C>v=SWORN1</C> at{" "}
          <C>&lt;operator-domain&gt;._report._sworn.&lt;rua-domain&gt;</C>. That
          is DMARC&rsquo;s external-destination check, and it is what stops
          receivers being turned into an attacker-directed mail cannon.
        </p>
        <p className={`${PROSE} mt-4`}>
          Receivers that honour <C>rua</C> should send at most one report a
          day per receiver and operator: counts of <C>pass</C>, <C>fail</C>{" "}
          and <C>none</C> per attested prefix and unit, with the reasons for
          failures. Counts only, never per-message or per-recipient data.
          Reports are JSON; the draft leaves the schema to a later revision.
        </p>

        {/* ------------------------------------------------ parsing */}
        <h2 className={H2} id="parsing">
          Parsing rules
        </h2>
        <p className={PROSE}>
          These rules decide whether a record is usable at all.
          Most of them exist so that an operator error surfaces as an error
          rather than as a silently different policy.
        </p>
        <ul className={`${PROSE} mt-4 list-disc space-y-2 pl-[1.1rem]`}>
          <li>Tag names are case-sensitive lowercase.</li>
          <li>
            <C>v</C> must be first.
          </li>
          <li>
            A repeated tag name makes the record <strong>malformed</strong>.
          </li>
          <li>
            A record may contain only printable US-ASCII (octets 0x20 to 0x7E) and
            horizontal tab. Anything else (CR, LF, NUL, DEL, or a non-ASCII
            space such as U+00A0) makes it <strong>malformed</strong>.
          </li>
          <li>
            Whitespace means space and tab, nothing else. It is stripped around
            tag names and values; whitespace left inside a value makes the
            record <strong>malformed</strong>.
          </li>
          <li>
            Multiple character-strings in one TXT RR are concatenated in order,
            without separators.
          </li>
          <li>
            If more than one TXT RR at a QNAME begins with <C>v=SWORN1</C>, the
            record set is in error and yields <C>permerror</C>. A verifier must
            not pick one arbitrarily.
          </li>
          <li>
            TXT RRs that do not begin with <C>v=SWORN1</C> are ignored, so
            SwornMail records coexist with everything else at the same name.
          </li>
        </ul>
        <p className={CAPTION}>
          The character rules are stated as octets on purpose: what counts as
          &ldquo;whitespace&rdquo; is where independent parsers tend to
          disagree, and a disagreement here would be a disagreement about a
          security decision.
        </p>
        <div className={NOTE}>
          <p className={PROSE}>
            <strong>Acceptance tightened within <C>-01</C>.</strong> These
            record shapes were accepted by at least one early <C>-01</C>{" "}
            implementation and are now malformed:
          </p>
          <ul className={`${PROSE} mt-4 list-disc space-y-2 pl-[1.1rem]`}>
            <li>
              a <C>u</C> coarser than a listed prefix;
            </li>
            <li>
              a <C>rua</C> outside the conservative <C>mailto:</C> form;
            </li>
            <li>any octet outside printable ASCII plus tab;</li>
            <li>
              a <C>pk</C> that is not canonical base64, or whose 32 octets are
              not an Ed25519 point;
            </li>
            <li>
              a number in <C>u</C> or a prefix length with a sign or a leading
              zero (<C>u=+64</C>, <C>u=064</C>, <C>/048</C>);
            </li>
            <li>a tag with an empty name (<C>=x</C>);</li>
            <li>
              an IPv6 address with an embedded IPv4 address anywhere but the
              end.
            </li>
          </ul>
          <p className={`${PROSE} mt-4`}>
            Token bytes are unchanged, every previously published vector still
            reproduces byte for byte, and new vectors were appended.{" "}
            <C>sworn genrecord</C> does not emit any of these shapes. If you
            wrote a record by hand, check it with <C>sworn record</C>. The{" "}
            <a
              href="https://github.com/swornmail/spec/blob/main/CHANGELOG.md"
              className={LINK}
            >
              spec changelog
            </a>{" "}
            describes each one.
          </p>
        </div>

        {/* ------------------------------------------------ prefixes */}
        <h2 className={H2} id="constraints">
          Prefix constraints
        </h2>
        <p className={PROSE}>
          Every prefix in <C>p=</C> must be canonical (masked, with no host
          bits set) and within the ranges the protocol admits. A non-canonical
          or out-of-range prefix yields <C>permerror</C>; it is not adjusted for
          you.
        </p>
        <p className={`${PROSE} mt-4`}>
          Prefix lengths run from <C>/32</C> to <C>/64</C>, and /48 to /64 is
          the recommended range; the /32 floor stops one attestation covering
          unrelated networks. A prefix must lie inside global unicast (
          <C>2000::/3</C>) and must not overlap Teredo (<C>2001::/32</C>) or
          6to4 (<C>2002::/16</C>).
        </p>

        {/* ------------------------------------------------ discovery */}
        <h2 className={H2} id="reverse">
          Reverse-tree pointer
        </h2>
        <p className={PROSE}>
          Optional, and only relevant to Mode 1. If you control your reverse
          zone, publishing a pointer there lets a receiver find you directly:
        </p>
        <pre className="code-block my-4">
          <code>
            _sworn.0.0.f.0.8.b.d.0.1.0.0.2.ip6.arpa. IN TXT{"\n"}
            {"    "}
            <span className="tok-k">
              &quot;v=SWORN1; d=mailer.example.com&quot;
            </span>
          </code>
        </pre>
        <p className={PROSE}>
          Without it, discovery falls back to your MTA&rsquo;s
          forward-confirmed PTR. Either way the operator&rsquo;s own policy
          record is fetched and checked; the pointer is a shortcut, not a source
          of authority.
        </p>

        {/* ------------------------------------------------ delegation */}
        <h2 className={H2} id="delegation">
          Delegation
        </h2>
        <p className={PROSE}>
          CNAMEs are permitted at both the <C>&lt;selector&gt;._sworn</C> and{" "}
          <C>_prefixes._sworn</C> labels, so key or prefix management can be
          delegated to a third party, such as an ESP.
        </p>
        <div className={NOTE_FLAG}>
          <p className={PROSE}>
            <strong>Delegation transfers real authority.</strong> Pointing{" "}
            <C>&lt;selector&gt;._sworn</C> at a third party gives them the
            ability to sign attestations that bind your domain&rsquo;s
            reputation; pointing <C>_prefixes._sworn</C> at them gives them
            control of which prefixes you appear to stand behind. Remove the
            CNAME when the relationship ends: a dangling CNAME whose target zone
            someone else later registers hands them your attestation identity.
          </p>
        </div>
        <p className={PROSE}>
          Every link in a delegated CNAME chain is part of the DNS trust path,
          which is one more reason to{" "}
          <a href="/verify/#dns" className={LINK}>
            sign your zone with DNSSEC
          </a>
          .
        </p>
      </DocShell>
      <Footer />
    </>
  );
}
