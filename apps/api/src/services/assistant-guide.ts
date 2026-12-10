/** Public product guidance only; never include staff data, keys or private routes. */
export const assistantGuide = [
  {
    id: 'G1',
    title: 'Find Scholarships',
    href: '/scholarships',
    text: 'Scholara is a scholarship discovery directory. Search all current published non-sample listings by keyword, nationality/region, host country, degree, funding, English requirements and deadline. Filters combine and URLs can be shared. Worldwide matches all nationalities; exclusions take priority. IELTS waived includes accepted English alternatives, so check the English notes. Home has eight results per numbered page. Detail pages contain eligibility, coverage/costs/document notes or legacy checklists. The Visit the official site button is below all scholarship information. Applications are completed on the provider portal, not on Scholara. Do not promise personal eligibility or acceptance. If a fact is absent, say Not specified and check the official site. New published records are searched live; samples, private drafts and expired opportunities are excluded from recommendations.',
  },
  {
    id: 'G2',
    title: 'How We Verify',
    href: '/how-we-verify',
    text: 'Structured scholarship records come from source information and editorial review. AI discoveries require human approval. Verified Official Link means a successful link availability check was recorded at the timestamp displayed; it is not endorsement, a guaranteed award or a guarantee that requirements have not changed. If no successful check exists, the page says Link not yet verified. Unknown costs are not free. Verify tuition, visa, flights, application fees and insurance on the provider portal. Do not invent dates, amounts, GPA, required documents or application steps. Closed pages remain for 30 days before returning gone; expired items are not search recommendations.',
  },
  {
    id: 'G3',
    title: 'Privacy Policy',
    href: '/privacy',
    text: 'Use published FAQs to answer site questions. Visitors can read without a student account. Scholarship email subscriptions, when available, require explicit consent and email confirmation and include an unsubscribe link. Contact the team via Contact for help the published information does not cover. The assistant has no access to private staff accounts, applications or unpublished submissions. Conversations stay in page memory and clear when closed; selected public listing references can be used for follow-up questions.',
  },
] as const;
export type AssistantEvidence = {
  id: string;
  title: string;
  href: string;
  text: string;
};
