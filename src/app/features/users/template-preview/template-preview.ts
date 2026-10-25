import { Component, OnInit, OnDestroy, ElementRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Adminservices } from '../../../core/services/adminServices/adminservices';

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';

@Component({
  selector: 'app-template-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './template-preview.html',
  styleUrls: ['./template-preview.css']
})
export class TemplatePreview implements OnInit, OnDestroy {
  @ViewChild('previewIframe') previewIframe!: ElementRef<HTMLIFrameElement>;

  templateId: number | null = null;
  templateName: string = 'Template Preview';
  sections: any[] = [];
  pages: any[] = [];
  currentPageId: number | null = null;
  isLoading: boolean = true;
  hasError: boolean = false;
  errorMessage: string = '';

  currentViewport: ViewportMode = 'desktop';
  linkToast: string | null = null;
  private toastTimer: any = null;
  private messageListener: any = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private adminServices: Adminservices,
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    // Listen for messages from inside iframe for link clicks
    this.messageListener = (event: MessageEvent) => {
      if (event.data && event.data.type === 'PREVIEW_NAVIGATE') {
        this.showLinkToast(`Link preview: "${event.data.href}"`);
      }
    };
    window.addEventListener('message', this.messageListener);

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.templateId = Number(idParam);
      this.loadTemplate(this.templateId);
    } else {
      this.setError('Template ID was not specified.');
    }
  }

  ngOnDestroy(): void {
    if (this.messageListener) {
      window.removeEventListener('message', this.messageListener);
    }
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
  }

  loadTemplate(id: number, pageId?: number): void {
    this.isLoading = true;
    this.hasError = false;
    this.errorMessage = '';

    this.adminServices.getTemplatePreview(id, pageId).subscribe({
      next: (res: any) => {
        if (!res || !res.success) {
          this.setError(res?.message || 'Failed to load template.');
          return;
        }

        const template = res.template;
        this.templateName = template?.name || `Template ${id}`;
        this.pages = res.pages || [];
        this.currentPageId = res.currentPageId || (this.pages.length > 0 ? this.pages[0].id : null);
        this.sections = (res.sections || []).sort(
          (a: any, b: any) => Number(a.section_order) - Number(b.section_order)
        );

        this.isLoading = false;
        this.cdr.detectChanges();

        // Render into iframe once view updates
        setTimeout(() => {
          this.updateIframeContent();
        }, 50);
      },
      error: (err: any) => {
        console.error('Error fetching template preview:', err);
        const message = err?.error?.message || 'Unable to connect to server to fetch template.';
        this.setError(message);
      }
    });
  }

  onSelectPage(pageId: number): void {
    if (this.templateId && pageId !== this.currentPageId) {
      this.loadTemplate(this.templateId, pageId);
    }
  }

  setViewport(mode: ViewportMode): void {
    this.currentViewport = mode;
  }

  setError(msg: string): void {
    this.hasError = true;
    this.errorMessage = msg;
    this.isLoading = false;
    this.cdr.detectChanges();
  }

  goBack(): void {
    const fromCategory = this.route.snapshot.queryParams['fromCategory'];
    if (fromCategory && fromCategory !== 'All') {
      this.router.navigate(['/userSide'], { queryParams: { category: fromCategory } });
    } else {
      this.router.navigate(['/userSide']);
    }
  }

  isCreatingWebsite: boolean = false;

  useThisTemplate(): void {
    if (!this.templateId || this.isCreatingWebsite) return;

    const token = localStorage.getItem('accessToken');
    if (!token) {
      this.showLinkToast('Please sign in to use this template.');
      this.router.navigate(['/login']);
      return;
    }

    this.isCreatingWebsite = true;
    this.cdr.detectChanges();

    this.adminServices.useTemplate(this.templateId).subscribe({
      next: (res: any) => {
        this.isCreatingWebsite = false;
        if (res && res.website && res.website.id) {
          this.router.navigate(['/builder', res.website.id]);
        }
      },
      error: (err: any) => {
        this.isCreatingWebsite = false;
        console.error('Error creating website:', err);
        const msg = err?.error?.message || 'Failed to create website. Please sign in or try again.';
        this.showLinkToast(msg);
        this.cdr.detectChanges();
      }
    });
  }


  private showLinkToast(message: string): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.linkToast = message;
    this.cdr.detectChanges();
    this.toastTimer = setTimeout(() => {
      this.linkToast = null;
      this.cdr.detectChanges();
    }, 3000);
  }

  private updateIframeContent(): void {
    if (!this.previewIframe || !this.previewIframe.nativeElement) return;
    const iframe = this.previewIframe.nativeElement;
    const docHtml = this.buildFullHtmlDocument();
    iframe.srcdoc = docHtml;
  }

  private buildFullHtmlDocument(): string {
    const sectionsHtml = this.sections.map(section => this.renderSectionHtml(section)).join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.escapeHtml(this.templateName)} - Preview</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    html, body {
      margin: 0;
      padding: 0;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      overflow-x: hidden;
      min-height: 100vh;
      background-color: #ffffff;
      color: #111827;
      scroll-behavior: smooth;
    }
    /* Safe link cursor and interaction */
    a {
      cursor: pointer;
    }
    /* Custom scrollbar */
    ::-webkit-scrollbar {
      width: 8px;
    }
    ::-webkit-scrollbar-track {
      background: #f1f5f9;
    }
    ::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 4px;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: #94a3b8;
    }
  </style>
</head>
<body class="antialiased">
  <div id="preview-root" class="w-full flex flex-col">
    ${sectionsHtml || '<div class="py-24 text-center text-gray-400 font-medium">No sections added to this template yet.</div>'}
  </div>

  <script>
    // Intercept clicks on links to prevent exiting the preview
    document.addEventListener('click', function(e) {
      var anchor = e.target.closest('a');
      if (anchor) {
        var href = anchor.getAttribute('href');
        // Let anchor hashtags on same page scroll smoothly
        if (href && href.startsWith('#') && href.length > 1) {
          return;
        }
        e.preventDefault();
        try {
          window.parent.postMessage({ type: 'PREVIEW_NAVIGATE', href: href || '#' }, '*');
        } catch (err) {}
      }
    });
  </script>
</body>
</html>`;
  }

  private renderSectionHtml(section: any): string {
    if (!section || !section.section_html) return '';

    // Handle sections bound to collection items
    if (section._collectionItems && section._collectionItems.length > 0) {
      return section._collectionItems.map((item: any) => {
        const itemData = {
          ...(section.default_data || {}),
          ...(section.changed_data || {}),
          ...(item.data || {})
        };
        return this.interpolatePlaceholders(section.section_html, itemData);
      }).join('\n');
    }

    const data = {
      ...(section.default_data || {}),
      ...(section.changed_data || {})
    };
    return this.interpolatePlaceholders(section.section_html, data);
  }

  private interpolatePlaceholders(html: string, data: any): string {
    if (!html) return '';
    return html.replace(/\{\{(.*?)\}\}/g, (match: string, key: string) => {
      const trimmedKey = key.trim();
      if (data && data[trimmedKey] !== undefined && data[trimmedKey] !== null) {
        return data[trimmedKey];
      }
      return match;
    });
  }

  private escapeHtml(str: string): string {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
