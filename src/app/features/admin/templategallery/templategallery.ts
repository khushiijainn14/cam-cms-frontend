import { Component, ChangeDetectorRef, inject, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { AppButton } from "../../../shared/components/button/button";
import { Adminservices } from '../../../core/services/adminServices/adminservices';

@Component({
  selector: 'app-templategallery',
  standalone: true,
  imports: [AppButton, CommonModule],
  templateUrl: './templategallery.html',
  styleUrl: './templategallery.css',
  encapsulation: ViewEncapsulation.None
})
export class Templategallery {
  constructor(private adminservice: Adminservices, private router: Router, private cdr:ChangeDetectorRef, private sanitizer: DomSanitizer){};

  templates: any[] = [];
  isLoading: boolean = true;

  ngOnInit() {
    this.loadTemplates();
  }

  loadTemplates() {
    this.adminservice.getAllTemplates().subscribe({
      next:(res:any)=>{
        //converting the res into a live preview of the template
        //here map is used to traverse each item of the res
        this.templates = res.map((t: any) => {
          const sections = typeof t.sections === 'string' ? JSON.parse(t.sections) : t.sections;
          //join merges all the individual HTML sections  one single
          const previewHtml = sections ? sections.map((s: any) => this.renderHtml(s)).join('') : '';
          return {
            ...t,
            sections,
            previewHtml
          };
        });
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading templates:', err);
        this.isLoading = false;
        this.cdr.detectChanges();
    }
    });
  }

  createTemplate() {
    this.adminservice.createTemplate().subscribe((res: any) => {
      this.adminservice.setTemplateId(res.id);
      this.adminservice.setTemplateName(res.name);
      this.adminservice.setSections(res.sections);
      this.router.navigate(['/adminSide/createTemplate']);
    });
  }

  editTemplate(template: any) {
    this.adminservice.setTemplateId(template.id);
    this.adminservice.setTemplateName(template.name);
    this.adminservice.setSections(template.sections || []);
    this.router.navigate(['/adminSide/createTemplate']);
  }

  deleteTemplate(id:number) {
    if(confirm('Are you sure you want to delete this templatee?')) {
      this.adminservice.deleteTemplate(id).subscribe(() => {
        this.loadTemplates();
      });
    }
  }

  renderHtml(section: any): string {
    if (!section || !section.section_html) return '';
    const data = { ...section.default_data, ...section.changed_data };
    return section.section_html.replace(/\{\{(.*?)\}\}/g, (match: any, key: string) => {
      const trimmedKey = key.trim();
      return data[trimmedKey] !== undefined ? data[trimmedKey] : match;
    });
  }

}
