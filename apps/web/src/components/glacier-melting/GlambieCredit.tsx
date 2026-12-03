import { WGMS_DATA_POLICY_URL } from '@/lib/glacierMeltingStructuredData';
import { LINK_CLASS_NAME } from '@/lib/linkClassName';

interface GlambieCreditProps {
  /** Citation of the GlaMBIE release, as the API served it. */
  citation: string;
  testId: string;
}

/**
 * The credit of a GlaMBIE section: the citation the data policy asks for and a link to that
 * policy, which states the license in words (open access with correct citation).
 */
export function GlambieCredit({ citation, testId }: GlambieCreditProps) {
  return (
    <div className="mt-2 space-y-1 text-sm text-fg-muted" data-testid={testId}>
      <p className="[overflow-wrap:anywhere]">Citation: {citation}</p>
      <p>
        Terms of use:{' '}
        <a
          href={WGMS_DATA_POLICY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS_NAME}
        >
          WGMS data policy
        </a>
        .
      </p>
    </div>
  );
}
