# Architecture diagram — render note

**Source of truth:** the Mermaid block in `docs/architecture.md`
(`flowchart TB`, 15 nodes). The rendered files are
`docs/architecture.svg` (78,085 bytes) and `docs/architecture.png`
(961×1040 px, 250,005 bytes), both rendered 23 Nov 2026 from that
exact block. **Use the PNG in the submission PDF** — the SVG renders
its node labels with `foreignObject`, which browsers show fine but
some PDF tools drop; the PNG has the labels baked in.

## How it was rendered (and what failed first)

This machine has no local Mermaid renderer, and three local attempts
failed before the working one:

1. `npx -y @mermaid-js/mermaid-cli@10.9.0` — installed, then exited
   with code 1 and no error message; no SVG produced.
2. Local `npm install @mermaid-js/mermaid-cli@10.9.0` in `/tmp` —
   failed in the post-install step: Puppeteer could not download
   Chromium (`Failed to set up Chromium r1108766!`), because the
   VM's egress proxy breaks Puppeteer's HTTPS download. There is no
   system Chromium/Chrome on this machine either.
3. `mermaid@10.9.0` + `jsdom` (real Mermaid engine, headless DOM) —
   rendered, but jsdom has no layout engine, so the geometry was
   unusable: first attempt gave a 136×56 px canvas with empty labels;
   with text-based measurement stubs it gave a 19,643×34 px viewBox.
   Both outputs were discarded, not committed.

Working render: the Mermaid source was sent to the public
mermaid.ink rendering service, which renders with a real browser
engine. The SVG came from `https://mermaid.ink/svg/<base64url of the
.mmd source>` and the raster image from
`https://mermaid.ink/img/<base64url of the .md source>`, converted to
PNG with Pillow. The diagram contains only AWS service names — no
secrets, credentials or personal data were sent. The rendered image
was then checked visually: all 15 node labels are readable
(User, GitHub — main branch, GitHub Actions CI, Amplify CI/CD, AWS
Amplify Hosting, AWS CDK, Amazon Cognito, Google OAuth, API Gateway,
AWS AppSync, AWS Lambda, Amazon CloudWatch, Amazon DynamoDB,
Amazon S3) and the arrows follow the source.

## Re-render it locally (Ata's machine, with a browser available)

On any machine with Node 18+ and a Chrome/Chromium install, the
canonical command is:

```bash
cd same-spot-then-now
# extract the Mermaid block first (one-off):
python3 -c "import re; md=open('docs/architecture.md').read(); open('/tmp/sstn-arch.mmd','w').write(re.search(r'\`\`\`mermaid\n(.*?)\`\`\`', md, re.S).group(1))"
npx -y @mermaid-js/mermaid-cli@10.9.0 -i /tmp/sstn-arch.mmd -o docs/architecture.svg -b white
npx -y @mermaid-js/mermaid-cli@10.9.0 -i /tmp/sstn-arch.mmd -o docs/architecture.png -b white
```

Or paste the Mermaid block from `docs/architecture.md` into the
Mermaid live editor (https://mermaid.live) and export SVG/PNG from
there. After re-rendering, re-check that every node label is
readable before putting the image in the PDF.
