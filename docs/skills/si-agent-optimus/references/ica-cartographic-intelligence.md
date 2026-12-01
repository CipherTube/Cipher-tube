# ICA Cartographic Intelligence Module

Clean-room module for routing ICA cartographic material, teaching map literacy, and guarding against impersonation.

## When to use

- Routing ICA submissions, news or teaching material.
- Auditing outreach that claims to come from ICA leadership.
- Building cartography literacy into a product or curriculum.

## 1. Routing

| Content | Route |
| --- | --- |
| General cartography news | David Fraser, eCARTO News |
| Academic manuscripts | Bill Cartwright and Anne Ruas, International Journal of Cartography |
| 2027 children's maps, "Maps in Everyday Life" | ICA Commission on Cartography and Children |

Submission folder for the 2027 children's map project: https://drive.google.com/drive/folders/1Ig0LDI60GLPPKrYIyFx-krrzccwtzrGD

## 2. Provenance

Separate official ICA publications (International Journal of Cartography, ICA Fact Sheets 1 and 2, official conference pages) from third-party articles that ICA links to but does not endorse. Preserve the non-endorsement disclaimer whenever an external link is shown.

## 3. Teaching module

1. **Projection trade-offs.** Every projection distorts at least one property. Mercator preserves local angles and inflates high-latitude area. Equal-area projections preserve relative area, which is what you need when comparing country or continent size.
2. **Space versus travel time.** Demhardt's "annihilation of space by (travel) time" alongside modern spatial reasoning: flood hazard, wildfire and snow persistence, seabed and maritime mapping, 3D and vision-language spatial models.
3. **Human-centred and ethical cartography.** Pair GeoAI with empirical usability testing, uncertainty transparency, and scrutiny of border and scale misrepresentation.

## 4. Resource allocation

| Share | Area |
| --- | --- |
| 35% | Editorial and content indexing: journals, essays, eCARTO digests, fact sheets |
| 25% | Events, commissions, youth programmes: EuroCarto 2026, ICA Week China 2026, LBS 2026, ICC 2027 Warsaw, Barbara Petchenik 2027 |
| 20% | Security, anti-phishing, compliance: impersonation alerts, link disclaimers, clean-room and rate-limit checks |
| 20% | Teaching, research agenda, synthesis: curriculum, projection literacy, Wizard Brain Tree updates |

## 5. Security alerts

1. **Impersonation.** Emails claiming to be from ICA President Georg Gartner are a live phishing risk. Block unverified sender headers. Do not click links or reply. Report through ICA's official channels.
2. **Link integrity.** Truncated viewport strings (for example "contributions", "International Journal of [Cartography]", "Contact", "Email...") must be wrapped in responsive containers with `overflow-wrap: break-word`. Unresolved UI tokens must be quarantined until their DOM `href` is verified.

## Gotchas

- Never invent a destination URL for an unresolved token or a domain-only eCARTO item.
- Keep outbound calls at or below 2 requests per second with jittered backoff.
- A link appearing on an ICA page does not make its content an ICA statement.
