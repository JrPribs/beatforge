import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

interface LicenseInfo {
  id: string;
  name: string;
  type: 'royalty_free' | 'creative_commons' | 'commercial' | 'custom';
  description: string;
  restrictions: string[];
  allowedUses: string[];
  attribution?: string;
  url?: string;
}

interface DrumKit {
  id: string;
  name: string;
  author: string;
  license: LicenseInfo;
  samples: number;
}

@Component({
  selector: 'app-licensing-info',
  template: `
    <div class="licensing-container">
      <header class="licensing-header">
        <h2>Licensing Information</h2>
        <p>Important legal information about the audio content used in your project</p>
      </header>

      <div class="licensing-content">
        <!-- Project Overview -->
        <section class="license-summary">
          <h3>Your Project License Status</h3>
          <div class="status-card" [class]="projectLicenseStatus().class">
            <div class="status-icon">{{ projectLicenseStatus().icon }}</div>
            <div class="status-content">
              <h4>{{ projectLicenseStatus().title }}</h4>
              <p>{{ projectLicenseStatus().description }}</p>
            </div>
          </div>
        </section>

        <!-- Built-in Content -->
        <section class="builtin-content">
          <h3>Built-in Drum Kits & Samples</h3>
          <p class="section-description">
            All built-in content included with BeatForge is royalty-free for your creative projects.
          </p>

          <div class="license-grid">
            @for (kit of builtInKits(); track kit.id) {
              <div class="license-card">
                <div class="kit-header">
                  <h4>{{ kit.name }}</h4>
                  <span class="license-badge" [class]="getLicenseBadgeClass(kit.license.type)">
                    {{ formatLicenseType(kit.license.type) }}
                  </span>
                </div>

                <div class="kit-details">
                  <p class="kit-author">by {{ kit.author }}</p>
                  <p class="kit-samples">{{ kit.samples }} samples</p>
                  <p class="kit-description">{{ kit.license.description }}</p>
                </div>

                <div class="license-terms">
                  <h5>Allowed Uses:</h5>
                  <ul class="terms-list allowed">
                    @for (use of kit.license.allowedUses; track use) {
                      <li>{{ use }}</li>
                    }
                  </ul>

                  @if (kit.license.restrictions.length > 0) {
                    <h5>Restrictions:</h5>
                    <ul class="terms-list restrictions">
                      @for (restriction of kit.license.restrictions; track restriction) {
                        <li>{{ restriction }}</li>
                      }
                    </ul>
                  }

                  @if (kit.license.attribution) {
                    <div class="attribution">
                      <h5>Attribution Required:</h5>
                      <code class="attribution-text">{{ kit.license.attribution }}</code>
                      <button
                        class="copy-btn"
                        (click)="copyAttribution(kit.license.attribution!)"
                        type="button"
                        [attr.aria-label]="'Copy attribution for ' + kit.name"
                      >
                        Copy
                      </button>
                    </div>
                  }

                  @if (kit.license.url) {
                    <a
                      [href]="kit.license.url"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="license-link"
                    >
                      View Full License
                    </a>
                  }
                </div>
              </div>
            }
          </div>
        </section>

        <!-- User Content Guidelines -->
        <section class="user-content">
          <h3>User Content Guidelines</h3>
          <p class="section-description">
            When importing your own samples or using third-party content, you are responsible for ensuring proper licensing.
          </p>

          <div class="guidelines-grid">
            <div class="guideline-card">
              <div class="guideline-icon">⚖️</div>
              <h4>Know Your Rights</h4>
              <p>
                Only use samples you own, have licensed, or that are in the public domain.
                When in doubt, consult with a legal professional.
              </p>
            </div>

            <div class="guideline-card">
              <div class="guideline-icon">📋</div>
              <h4>Keep Records</h4>
              <p>
                Maintain documentation of all licenses, permissions, and sources for any
                imported audio content.
              </p>
            </div>

            <div class="guideline-card">
              <div class="guideline-icon">🔍</div>
              <h4>Check Commercial Use</h4>
              <p>
                If you plan to sell or monetize your beats, ensure all samples are
                cleared for commercial use.
              </p>
            </div>

            <div class="guideline-card">
              <div class="guideline-icon">💳</div>
              <h4>Attribution Requirements</h4>
              <p>
                Some licenses require attribution. Include proper credits in your
                releases when required.
              </p>
            </div>
          </div>
        </section>

        <!-- Common License Types -->
        <section class="license-types">
          <h3>Understanding License Types</h3>

          <div class="license-explanations">
            <details class="license-detail">
              <summary>
                <span class="license-badge royalty-free">Royalty Free</span>
                What does this mean?
              </summary>
              <div class="license-explanation">
                <p>
                  You can use this content without paying ongoing royalties. You typically
                  pay once (or get it for free) and can use it in multiple projects.
                </p>
                <p><strong>Common uses:</strong> Background music, commercial projects, YouTube videos</p>
                <p><strong>Note:</strong> "Royalty-free" doesn't mean "copyright-free" - attribution may still be required.</p>
              </div>
            </details>

            <details class="license-detail">
              <summary>
                <span class="license-badge creative-commons">Creative Commons</span>
                What does this mean?
              </summary>
              <div class="license-explanation">
                <p>
                  Free to use with specific conditions that vary by CC license type.
                  Common conditions include attribution, share-alike, or non-commercial use only.
                </p>
                <p><strong>Common types:</strong> CC BY (attribution), CC BY-SA (share-alike), CC BY-NC (non-commercial)</p>
                <p><strong>Note:</strong> Always check the specific CC license requirements.</p>
              </div>
            </details>

            <details class="license-detail">
              <summary>
                <span class="license-badge commercial">Commercial License</span>
                What does this mean?
              </summary>
              <div class="license-explanation">
                <p>
                  Purchased license that allows commercial use. Terms vary but typically
                  include broader usage rights than free alternatives.
                </p>
                <p><strong>Benefits:</strong> Commercial use, often no attribution required, broader distribution rights</p>
                <p><strong>Note:</strong> Read the specific terms of each commercial license.</p>
              </div>
            </details>

            <details class="license-detail">
              <summary>
                <span class="license-badge custom">Custom License</span>
                What does this mean?
              </summary>
              <div class="license-explanation">
                <p>
                  Unique terms negotiated with the content creator. Can range from very
                  restrictive to very permissive depending on the agreement.
                </p>
                <p><strong>Important:</strong> Custom licenses require careful review of all terms and conditions.</p>
                <p><strong>Advice:</strong> Consider legal consultation for valuable commercial projects.</p>
              </div>
            </details>
          </div>
        </section>

        <!-- Disclaimer -->
        <section class="disclaimer">
          <h3>Legal Disclaimer</h3>
          <div class="disclaimer-content">
            <p>
              <strong>This information is provided for educational purposes only and does not constitute legal advice.</strong>
            </p>
            <p>
              BeatForge provides built-in content under the terms specified, but users are solely responsible
              for ensuring proper licensing of any imported or third-party content. When in doubt about
              licensing requirements, especially for commercial projects, consult with a qualified legal professional.
            </p>
            <p>
              License terms can change, and it's your responsibility to stay current with the latest requirements
              for any content you use in your projects.
            </p>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: [`
    .licensing-container {
      max-width: 900px;
      margin: 0 auto;
      padding: 2rem;
    }

    .licensing-header {
      text-align: center;
      margin-bottom: 3rem;
      padding-bottom: 1.5rem;
      border-bottom: 2px solid var(--border-color);
    }

    .licensing-header h2 {
      color: var(--text-primary);
      margin: 0 0 0.75rem 0;
      font-size: 2rem;
      font-weight: 600;
    }

    .licensing-header p {
      color: var(--text-secondary);
      font-size: 1.1rem;
      margin: 0;
      line-height: 1.5;
    }

    .licensing-content section {
      margin-bottom: 3rem;
    }

    .licensing-content h3 {
      color: var(--text-primary);
      font-size: 1.4rem;
      font-weight: 600;
      margin: 0 0 1rem 0;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid var(--border-color);
    }

    .section-description {
      color: var(--text-secondary);
      font-size: 1rem;
      line-height: 1.6;
      margin-bottom: 1.5rem;
    }

    /* Status Card */
    .status-card {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1.5rem;
      border-radius: 12px;
      border-left: 4px solid;
    }

    .status-card.clear {
      background: rgba(34, 197, 94, 0.1);
      border-left-color: #22c55e;
    }

    .status-card.warning {
      background: rgba(251, 191, 36, 0.1);
      border-left-color: #fbbf24;
    }

    .status-card.error {
      background: rgba(239, 68, 68, 0.1);
      border-left-color: #ef4444;
    }

    .status-icon {
      font-size: 2rem;
    }

    .status-content h4 {
      color: var(--text-primary);
      margin: 0 0 0.5rem 0;
      font-size: 1.1rem;
      font-weight: 600;
    }

    .status-content p {
      color: var(--text-secondary);
      margin: 0;
      line-height: 1.5;
    }

    /* License Grid */
    .license-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
      gap: 1.5rem;
    }

    .license-card {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 1.5rem;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .license-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
    }

    .kit-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid var(--border-color);
    }

    .kit-header h4 {
      color: var(--text-primary);
      margin: 0;
      font-size: 1.1rem;
      font-weight: 600;
    }

    .license-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .license-badge.royalty-free {
      background: rgba(34, 197, 94, 0.2);
      color: #059669;
    }

    .license-badge.creative-commons {
      background: rgba(59, 130, 246, 0.2);
      color: #2563eb;
    }

    .license-badge.commercial {
      background: rgba(168, 85, 247, 0.2);
      color: #7c3aed;
    }

    .license-badge.custom {
      background: rgba(251, 191, 36, 0.2);
      color: #d97706;
    }

    .kit-details {
      margin-bottom: 1.5rem;
    }

    .kit-author {
      color: var(--text-secondary);
      font-size: 0.9rem;
      margin: 0 0 0.25rem 0;
      font-style: italic;
    }

    .kit-samples {
      color: var(--text-secondary);
      font-size: 0.85rem;
      margin: 0 0 0.75rem 0;
    }

    .kit-description {
      color: var(--text-primary);
      font-size: 0.9rem;
      line-height: 1.5;
      margin: 0;
    }

    .license-terms h5 {
      color: var(--text-primary);
      font-size: 0.9rem;
      font-weight: 600;
      margin: 1rem 0 0.5rem 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .terms-list {
      margin: 0 0 1rem 0;
      padding-left: 1.25rem;
      list-style: none;
    }

    .terms-list li {
      position: relative;
      font-size: 0.85rem;
      line-height: 1.5;
      margin-bottom: 0.25rem;
      padding-left: 0.5rem;
    }

    .terms-list.allowed li::before {
      content: '✓';
      position: absolute;
      left: -1rem;
      color: #22c55e;
      font-weight: bold;
    }

    .terms-list.restrictions li::before {
      content: '✗';
      position: absolute;
      left: -1rem;
      color: #ef4444;
      font-weight: bold;
    }

    .attribution {
      background: var(--bg-primary);
      border: 1px solid var(--border-color);
      border-radius: 6px;
      padding: 1rem;
      margin-top: 1rem;
    }

    .attribution-text {
      display: block;
      background: var(--bg-tertiary);
      padding: 0.75rem;
      border-radius: 4px;
      font-family: 'Courier New', monospace;
      font-size: 0.8rem;
      color: var(--text-primary);
      word-break: break-all;
      margin: 0.5rem 0;
    }

    .copy-btn {
      padding: 0.5rem 1rem;
      background: var(--accent-color);
      color: white;
      border: none;
      border-radius: 4px;
      font-size: 0.8rem;
      cursor: pointer;
      transition: background 0.2s ease;
    }

    .copy-btn:hover {
      background: var(--accent-color-dark);
    }

    .license-link {
      display: inline-block;
      color: var(--accent-color);
      text-decoration: none;
      font-size: 0.85rem;
      font-weight: 500;
      margin-top: 0.5rem;
      transition: color 0.2s ease;
    }

    .license-link:hover {
      color: var(--accent-color-dark);
      text-decoration: underline;
    }

    /* Guidelines Grid */
    .guidelines-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1.5rem;
    }

    .guideline-card {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 1.5rem;
      text-align: center;
      transition: transform 0.2s ease;
    }

    .guideline-card:hover {
      transform: translateY(-2px);
    }

    .guideline-icon {
      font-size: 2.5rem;
      margin-bottom: 1rem;
    }

    .guideline-card h4 {
      color: var(--text-primary);
      margin: 0 0 0.75rem 0;
      font-size: 1.1rem;
      font-weight: 600;
    }

    .guideline-card p {
      color: var(--text-secondary);
      font-size: 0.9rem;
      line-height: 1.5;
      margin: 0;
    }

    /* License Explanations */
    .license-explanations {
      space-y: 1rem;
    }

    .license-detail {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      margin-bottom: 1rem;
      overflow: hidden;
    }

    .license-detail summary {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1rem 1.5rem;
      cursor: pointer;
      font-weight: 500;
      color: var(--text-primary);
      transition: background 0.2s ease;
    }

    .license-detail summary:hover {
      background: var(--bg-primary);
    }

    .license-detail[open] summary {
      background: var(--bg-primary);
      border-bottom: 1px solid var(--border-color);
    }

    .license-explanation {
      padding: 1.5rem;
    }

    .license-explanation p {
      color: var(--text-secondary);
      line-height: 1.6;
      margin: 0 0 1rem 0;
    }

    .license-explanation p:last-child {
      margin-bottom: 0;
    }

    /* Disclaimer */
    .disclaimer {
      background: var(--bg-secondary);
      border: 2px solid var(--warning-color);
      border-radius: 12px;
      padding: 2rem;
    }

    .disclaimer h3 {
      color: var(--warning-color);
      border-bottom-color: var(--warning-color);
    }

    .disclaimer-content p {
      color: var(--text-secondary);
      line-height: 1.6;
      margin: 0 0 1rem 0;
    }

    .disclaimer-content p:last-child {
      margin-bottom: 0;
    }

    .disclaimer-content strong {
      color: var(--text-primary);
    }

    @media (max-width: 768px) {
      .licensing-container {
        padding: 1rem;
      }

      .licensing-header h2 {
        font-size: 1.5rem;
      }

      .license-grid,
      .guidelines-grid {
        grid-template-columns: 1fr;
      }

      .kit-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.5rem;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LicensingInfoComponent {
  private readonly _builtInKits = signal<DrumKit[]>([
    {
      id: 'kit-acoustic-01',
      name: 'Classic Acoustic Kit',
      author: 'BeatForge Studio',
      samples: 24,
      license: {
        id: 'bf-royalty-free-001',
        name: 'BeatForge Royalty-Free License',
        type: 'royalty_free',
        description: 'Free to use in personal and commercial projects without ongoing royalties.',
        allowedUses: [
          'Personal music production',
          'Commercial releases and sales',
          'Live performances',
          'Broadcast and streaming',
          'Video game and app soundtracks',
          'YouTube and social media content'
        ],
        restrictions: [
          'Cannot resell as standalone samples',
          'Cannot redistribute in sample libraries',
          'Cannot claim exclusive rights to the content'
        ]
      }
    },
    {
      id: 'kit-electronic-01',
      name: 'Future Bass Essentials',
      author: 'BeatForge Studio',
      samples: 18,
      license: {
        id: 'bf-royalty-free-001',
        name: 'BeatForge Royalty-Free License',
        type: 'royalty_free',
        description: 'Free to use in personal and commercial projects without ongoing royalties.',
        allowedUses: [
          'Personal music production',
          'Commercial releases and sales',
          'Live performances',
          'Broadcast and streaming',
          'Video game and app soundtracks',
          'YouTube and social media content'
        ],
        restrictions: [
          'Cannot resell as standalone samples',
          'Cannot redistribute in sample libraries',
          'Cannot claim exclusive rights to the content'
        ]
      }
    },
    {
      id: 'kit-vintage-01',
      name: 'Vintage Breaks Collection',
      author: 'RetroSounds Collective',
      samples: 32,
      license: {
        id: 'cc-by-sa-4.0',
        name: 'Creative Commons BY-SA 4.0',
        type: 'creative_commons',
        description: 'Free to use with attribution and share-alike requirements.',
        allowedUses: [
          'Personal and commercial projects',
          'Remixing and adaptation',
          'Distribution and sharing',
          'Educational use'
        ],
        restrictions: [
          'Must provide attribution',
          'Derivative works must use same license',
          'Cannot apply additional restrictions'
        ],
        attribution: 'Vintage Breaks Collection by RetroSounds Collective (CC BY-SA 4.0)',
        url: 'https://creativecommons.org/licenses/by-sa/4.0/'
      }
    },
    {
      id: 'kit-trap-01',
      name: 'Modern Trap Pack',
      author: 'Urban Beats Ltd.',
      samples: 20,
      license: {
        id: 'urban-commercial-001',
        name: 'Urban Beats Commercial License',
        type: 'commercial',
        description: 'Premium commercial license with extended usage rights.',
        allowedUses: [
          'Unlimited commercial releases',
          'Major label distribution',
          'Sync licensing opportunities',
          'Exclusive usage rights',
          'No attribution required'
        ],
        restrictions: [
          'Cannot resell as sample pack',
          'Cannot sub-license to third parties'
        ],
        url: 'https://urbanbeats.example.com/license'
      }
    }
  ]);

  protected readonly builtInKits = this._builtInKits.asReadonly();

  protected readonly projectLicenseStatus = computed(() => {
    const kits = this.builtInKits();
    const hasAttribution = kits.some(kit => kit.license.attribution);
    const hasRestrictions = kits.some(kit => kit.license.restrictions.length > 0);

    if (hasAttribution || hasRestrictions) {
      return {
        class: 'warning',
        icon: '⚠️',
        title: 'Review Required',
        description: 'Some content requires attribution or has usage restrictions. Please review the details below.'
      };
    }

    return {
      class: 'clear',
      icon: '✅',
      title: 'Clear for Use',
      description: 'All built-in content is cleared for personal and commercial use without additional requirements.'
    };
  });

  protected getLicenseBadgeClass(type: string): string {
    return type.replace('_', '-');
  }

  protected formatLicenseType(type: string): string {
    switch (type) {
      case 'royalty_free':
        return 'Royalty Free';
      case 'creative_commons':
        return 'Creative Commons';
      case 'commercial':
        return 'Commercial';
      case 'custom':
        return 'Custom';
      default:
        return type;
    }
  }

  protected async copyAttribution(attribution: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(attribution);
      // In a real app, you'd show a toast notification here
      console.log('Attribution copied to clipboard');
    } catch (error) {
      console.error('Failed to copy attribution:', error);
      // Fallback: select the text
      this.selectText(attribution);
    }
  }

  private selectText(text: string): void {
    // Fallback method for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
    } catch (error) {
      console.error('Fallback copy failed:', error);
    }
    document.body.removeChild(textArea);
  }
}