# Compliance and Due Diligence Gate

Mandatory gate every Superagent runs before dispatching work.

## Gate order

1. **Request integrity.** Inputs present, unambiguous, in scope. Missing fields stop the run; they are never inferred.
2. **Jurisdiction.** Identify where the data subject, the operator and the infrastructure sit. Requirements apply per jurisdiction, not per company.
3. **Data classification.** Personal data, special category data, financial data, health data, children's data, or none. Classification drives retention and transfer rules.
4. **Legal basis.** Contract, consent, legitimate interest, legal obligation or vital interest. Record which, and for what.
5. **IP cleanliness.** Confirm the work is an original implementation. If a pattern came from an external source, record the concept, not the code.
6. **Export control.** Screen destinations and parties against applicable export and sanctions regimes before any cross-border transfer.
7. **AI governance.** Disclose automated decision-making where required; keep a human review path for consequential outcomes.
8. **Retention.** Define how long outputs live and who can delete them.

## Due diligence record

Every gate run writes a record with: timestamp, requester, task, jurisdictions, classification, legal basis, IP status, decision, and the name of the gate that stopped it if it stopped.

## What this gate does not do

It does not make a system compliant. It makes non-compliance visible and blocks it. Legal sufficiency is a question for counsel in each jurisdiction.

## Stop conditions

- Unidentified jurisdiction with personal data in scope.
- No legal basis recorded.
- Unverified external code in the execution path.
- Sanctioned party or destination in scope.
