import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Adminservices } from '../../../core/services/adminServices/adminservices';

@Component({
  selector: 'app-template-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './template-preview.html'
})
export class TemplatePreview implements OnInit {
  templateId: number | null = null;
  templateName: string = 'Template Preview';
  sections: any[] = [];
  isLoading: boolean = true;
  hasError: boolean = false;
  errorMessage: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private adminServices: Adminservices
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.templateId = Number(idParam);
      this.loadTemplate(this.templateId);
    } else {
      this.setError('Template ID not provided.');
    }
  }

  loadTemplate(id: number): void {
    this.isLoading = true;
    this.hasError = false;

    this.adminServices.getAllTemplates().subscribe({
      next: (templates: any) => {
        const template = templates.find((t: any) => t.id === id);
        if (template) {
          this.templateName = template.name || 'Template Preview';
          const rawSections = typeof template.sections === 'string' ? JSON.parse(template.sections) : template.sections;
          this.sections = rawSections || [];
          this.isLoading = false;
        } else {
          this.setError('Template not found.');
        }
      },
      error: (err: any) => {
        console.error('Error fetching template:', err);
        this.setError('Failed to load template.');
      }
    });
  }

  setError(msg: string): void {
    this.hasError = true;
    this.errorMessage = msg;
    this.isLoading = false;
  }

  goBack(): void {
    this.router.navigate(['/userSide']);
  }

  renderPreviewHtml(html: string, section: any): string {
    if (!html) return '';

    if (section._collectionItems && section._collectionItems.length > 0) {
      return section._collectionItems.map((item: any) => {
        const itemData = { ...section?.default_data, ...section?.changed_data, ...item.data };
        return this.renderSinglePreviewHtml(html, itemData);
      }).join('');
    }

    const data = { ...section?.default_data, ...section?.changed_data };
    return this.renderSinglePreviewHtml(html, data);
  }

  private renderSinglePreviewHtml(html: string, data: any): string {
    return html.replace(/\{\{(.*?)\}\}/g, (match: string, key: string) => {
      const trimmedKey = key.trim();
      return data[trimmedKey] !== undefined ? data[trimmedKey] : match;
    });
  }
}
