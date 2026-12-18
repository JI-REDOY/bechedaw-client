export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[#E4DFD4] bg-white p-8 sm:p-10 space-y-6">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#0E5A46]">
            Marketplace Policies
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-[#141917]">
            Terms of Service &amp; Privacy
          </h1>
        </div>
        <div className="space-y-4 text-sm leading-relaxed text-[#5B645F]">
          <p>
            <strong className="text-[#141917]">1. Seller Verification:</strong> All sellers must
            submit accurate business details and valid identification before publishing listings.
            Administrators reserve the right to approve, reject, or suspend seller privileges.
          </p>
          <p>
            <strong className="text-[#141917]">2. Listing Moderation:</strong> Every listing enters
            a pending queue for moderation. Counterfeit, prohibited, or misleadingly priced items
            are rejected.
          </p>
          <p>
            <strong className="text-[#141917]">3. Protected Payments &amp; Refunds:</strong> Online
            payments processed through Stripe or SSLCommerz are verified server-side against
            database prices. Refund disputes are reviewed by platform administrators.
          </p>
          <p>
            <strong className="text-[#141917]">4. Authentic Reviews:</strong> Only buyers with
            delivered orders may leave one verified review per order. Abusive reviews may be removed
            by administrators.
          </p>
        </div>
      </div>
    </div>
  );
}
