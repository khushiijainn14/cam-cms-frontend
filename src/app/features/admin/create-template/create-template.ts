import { Component, Input, OnInit, OnDestroy, ChangeDetectorRef, inject, forwardRef, Inject, ViewChild, ElementRef, HostListener } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { DragDropModule, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Adminservices } from '../../../core/services/adminServices/adminservices';
import { AppButton } from "../../../shared/components/button/button";
import { Router } from '@angular/router';
import { InlineEditDirective } from '../../../shared/directives/inline-edit.directive';
import { HistoryService, TemplateState } from '../../../core/services/history/history.service';

@Component({
  selector: 'app-create-template',
  imports: [CommonModule, FormsModule, forwardRef(() => AppButton), DragDropModule, InlineEditDirective],
  templateUrl: './create-template.html',
  styleUrl: './create-template.css',
})

export class CreateTemplate implements OnInit, OnDestroy {
  elements: any[] = [];
  sections: any[] = [];
  tempName: string = '';
  categories: string[] = [
    'Business',
    'Portfolio',
    'Restaurant & Cafe',
    'E-commerce',
    'Blog & Magazine',
    'Landing Pages',
    'Education'
  ];
  tempCategory: string = 'Business';
  tempDescription: string = '';
  middleSections: any[] = [];
  header: any;
  footer: any;
  pages: any[] = [];
  currentPage: any = null;
  loadingElements: boolean = false;
  saveButtonText: string = 'Save Template';
  isSaving: boolean = false;
  selectedSection: any = null;
  editingSection: any = null;
  // Selection State
  isModalOpen: boolean = false;
  isCMSModalOpen: boolean = false;
  isPagesModalOpen: boolean = false;
  isSectionsOrderModalOpen: boolean = false;
  allCollections: any[] = [];
  selectedCollection: any = null;
  collectionItems: any[] = [];
  allImages: any[] = [];
  isUploading: boolean = false;
  uploadError: string = '';
  uploadSuccess: string = '';
  imageSearchQuery: string = '';
  isLoadingImages: boolean = false;
  isMediaLibraryModalOpen: boolean = false;
  mediaLibraryTargetKey: string | null = null;
  isDraggingFile: boolean = false;
  currentEditingKey: string | null = null;

  private updateSubject = new Subject<any>();
  private nameUpdateSubject = new Subject<string>();

  get middleDropIds(): string[] {
    return this.middleSections.map((s: any) => 'section' + s.id);
  }

  constructor(
    @Inject(forwardRef(() => Adminservices)) private adminservices: Adminservices,
    private historyService: HistoryService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) { };

  ngOnInit() {
    this.getToolBoxElements();
    this.setupAutoSave();
    this.setupNameAutoSave();

    const templateId = this.adminservices.getTemplateId();
    this.tempName = this.adminservices.getTemplateName();
    this.tempCategory = this.adminservices.getTemplateCategory() || 'Business';
    this.tempDescription = this.adminservices.getTemplateDescription() || '';

    if (templateId) {
      this.loadPages(templateId);
      this.loadCollections();
      this.loadImages();
    } else {
      // If no template ID, we might be starting fresh
      // This part depends on how you expect the user to reach this page.
      // Usually they come from a gallery or a "Create" button that calls createTemplate.
    }
  }

  loadPages(templateId: number) {
    this.adminservices.getPages(templateId).subscribe({
      next: (pages: any) => {
        this.pages = pages || [];
        if (this.pages.length > 0) {
          // If we have pages, select the first one (usually Home)
          this.selectPage(this.pages[0], false); // Pass false to skip saving history during initial load
          setTimeout(() => this.saveHistory(), 500);
        } else {
          // Check if sections already exist in service
          const serviceSections = this.adminservices.getSections();
          if (serviceSections && serviceSections.length > 0) {
            this.processSections(serviceSections);
          } else {
            this.adminservices.getTemplateSections(templateId).subscribe({
              next: (sections: any) => this.processSections(sections),
              error: (err) => console.error('Error fetching template sections:', err)
            });
          }
          // Also create a default Home page for this template
          this.adminservices.addPage({ templateId, name: 'Home', slug: 'home' }).subscribe({
            next: (newPage: any) => {
              this.pages = [newPage];
              this.currentPage = newPage;
            }
          });
        }
      },
      error: (err) => {
        console.error('Error fetching pages:', err);
        const serviceSections = this.adminservices.getSections();
        if (serviceSections && serviceSections.length > 0) {
          this.processSections(serviceSections);
        } else {
          this.adminservices.getTemplateSections(templateId).subscribe({
            next: (sections: any) => this.processSections(sections),
            error: (e) => console.error('Fallback getTemplateSections error:', e)
          });
        }
      }
    });
  }

  selectPage(page: any, saveHistory: boolean = true) {
    if (saveHistory) this.saveHistory();
    this.currentPage = page;
    this.isPagesModalOpen = false;
    this.adminservices.getSectionsByPage(page.id).subscribe({
      next: (sections: any) => {
        this.processSections(sections);
      },
      error: (err) => console.error('Error fetching sections for page:', err)
    });
  }

  addPage() {
    const name = prompt('Enter page name (e.g., About Us):');
    if (!name) return;
    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const templateId = this.adminservices.getTemplateId();

    this.adminservices.addPage({ templateId, name, slug }).subscribe({
      next: (newPage: any) => {
        this.saveHistory();
        this.pages.push(newPage);
        this.selectPage(newPage);
      },
      error: (err) => alert('Error creating page. Slug might already exist.')
    });
  }

  onDeletePage(page: any, event: Event) {
    event.stopPropagation();
    if (this.pages.length <= 1) {
      alert('You cannot delete the last page.');
      return;
    }
    if (confirm(`Are you sure you want to delete the page "${page.name}"?`)) {
      this.adminservices.deletePage(page.id).subscribe({
        next: () => {
          this.saveHistory();
          this.pages = this.pages.filter(p => p.id !== page.id);
          if (this.currentPage?.id === page.id) {
            this.selectPage(this.pages[0]);
          }
        },
        error: (err) => console.error('Error deleting page:', err)
      });
    }
  }

  private processSections(sections: any[]) {
    this.sections = sections.map(s => ({
      ...s,
      changed_data: s.changed_data || {}
    }));
    this.header = this.sections.find(s => s.section_type === 'header');
    this.footer = this.sections.find(s => s.section_type === 'footer');
    this.middleSections = this.sections
      .filter(s => s.section_type === 'other')
      .sort((a, b) => Number(a.section_order) - Number(b.section_order));
    // Fetch collection items for bound sections
    this.sections.forEach(s => {
      if (s.collection_id) {
        this.adminservices.getCollectionItems(s.collection_id).subscribe({
          next: (items: any) => {
            s._collectionItems = items;
            this.cdr.detectChanges();
          }
        });
      }
    });
    this.cdr.detectChanges();
  }

  ngOnDestroy() {
    this.updateSubject.complete();
    this.nameUpdateSubject.complete();
  }

  setupAutoSave() {
    this.updateSubject.pipe(debounceTime(800)).subscribe(section => {
      this.adminservices.updateSection({
        sectionId: section.id,
        html: section.section_html,
        schema: section.element_schema,
        defaultData: section.default_data,
        changedData: section.changed_data
      }).subscribe({
        next: (res) => console.log('Section auto-saved:', res),
        error: (err) => console.error('Auto-save error:', err)
      });
    });
  }

  setupNameAutoSave() {
    this.nameUpdateSubject.pipe(debounceTime(800)).subscribe(name => {
      const templateId = this.adminservices.getTemplateId();
      if (!templateId) return;

      this.adminservices.updateTemplateName({
        templateId,
        name,
        category: this.tempCategory,
        description: this.tempDescription
      }).subscribe({
        next: (res) => console.log('Template metadata auto-saved:', res),
        error: (err) => console.error('Template metadata auto-save error:', err)
      });
    });
  }

  selectSection(section: any) {
    if (!section) return;
    this.selectedSection = section;
    this.editingSection = section;
    if (!this.editingSection.changed_data) {
      this.editingSection.changed_data = {};
    }
    this.isModalOpen = true;
    this.cdr.detectChanges();
  }

  closeModal() {
    this.isModalOpen = false;
    this.editingSection = null;
    this.cdr.detectChanges();
  }

  onFieldChange(key: string, value: any) {
    if (!this.editingSection) return;
    if (!this.editingSection.changed_data) {
      this.editingSection.changed_data = {};
    }
    this.editingSection.changed_data[key] = value;
    this.saveHistory();
    this.updateSubject.next(this.editingSection);
    this.cdr.detectChanges();
  }

  onInlineUpdate(section: any, event: { key: string, value: string }) {
    if (!section) return;
    if (!section.changed_data) {
      section.changed_data = {};
    }
    
    // Only update and save if the value actually changed
    const currentValue = (section.changed_data[event.key] !== undefined) 
      ? section.changed_data[event.key] 
      : (section.default_data ? section.default_data[event.key] : '');

    if (currentValue !== event.value) {
      this.saveHistory();
      section.changed_data[event.key] = event.value;
      this.updateSubject.next(section);
      this.cdr.detectChanges();
    }
  }
  

  getObjectKeys(obj: any): string[] {
    return obj ? Object.keys(obj) : [];
  }

  // add(a: number, b:number): number{
  //   return a+b;
  // }

  getToolBoxElements() {
    this.loadingElements = true;
    this.adminservices.toolboxElememts().subscribe({
      next: (res: any) => {
        this.elements = res;
        this.loadingElements = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.loadingElements = false;
        this.cdr.detectChanges();
      }
    });
  }

  getNextOrder(prevOrder: number) {
    const sorted = [...this.sections].sort(
      (a: any, b: any) => a.section_order - b.section_order
    );
    const currentIndex = sorted.findIndex(
      (s: any) => s.section_order === prevOrder
    );
    if (currentIndex === -1) return null;
    const nextSection = sorted[currentIndex + 1];
    return nextSection ? nextSection.section_order : null;
  }

  addSection(section: any) {
    const tempId = this.adminservices.getTemplateId();
    const prevOrder = section.section_order;
    const nextOrder = this.getNextOrder(prevOrder);
    this.adminservices.addSection({
      tempId,
      pageId: this.currentPage.id,
      prevOrder,
      nextOrder
    }).subscribe({
      next: (res: any) => {
        this.saveHistory();
        this.middleSections = res.middleSection;
        this.sections = [
          this.header,
          ...this.middleSections,
          this.footer
        ].sort((a: any, b: any) => a.section_order - b.section_order);
        this.cdr.detectChanges();
      },
      error: (err) => console.log(err)
    });
  }

  saveTemplate() {
    if (this.isSaving) return;
    this.isSaving = true;
    this.saveButtonText = 'Saving...';
    this.adminservices.setTemplateName(this.tempName);
    this.adminservices.setTemplateCategory(this.tempCategory);
    this.adminservices.setTemplateDescription(this.tempDescription);

    const templateId = this.adminservices.getTemplateId();
    if (templateId) {
      this.adminservices.updateTemplateName({
        templateId,
        name: this.tempName,
        category: this.tempCategory,
        description: this.tempDescription
      }).subscribe({
        next: () => {
          this.isSaving = false;
          this.saveButtonText = 'Saved';
          this.cdr.detectChanges();
          setTimeout(() => {
            this.saveButtonText = 'Save Template';
            this.cdr.detectChanges();
          }, 2000);
        },
        error: () => {
          this.isSaving = false;
          this.saveButtonText = 'Save Template';
          this.cdr.detectChanges();
        }
      });
    } else {
      setTimeout(() => {
        this.isSaving = false;
        this.saveButtonText = 'Saved';
        this.cdr.detectChanges();
        setTimeout(() => {
          this.saveButtonText = 'Save Template';
          this.cdr.detectChanges();
        }, 2000);
      }, 500);
    }
  }

  onNameChange(event: any) {
    this.saveHistory();
    this.tempName = event.target.value;
    this.nameUpdateSubject.next(this.tempName);
  }

  onCategoryChange(cat: string) {
    this.saveHistory();
    this.tempCategory = cat;
    this.adminservices.setTemplateCategory(cat);
    this.nameUpdateSubject.next(this.tempName);
  }

  onDescriptionChange(desc: string) {
    this.saveHistory();
    this.tempDescription = desc;
    this.adminservices.setTemplateDescription(desc);
    this.nameUpdateSubject.next(this.tempName);
  }

  onDrop(event: CdkDragDrop<any>, targetSection: any) {
    if (event.previousContainer === event.container) return;
    const element = event.item.data;
    targetSection.section_html = element.html || element.section_html;
    targetSection.element_schema = element.element_schema || element.schema;
    targetSection.default_data = element.default_data;
    targetSection.element_name = element.name;
    targetSection.changed_data = targetSection.changed_data || {};
    this.saveHistory();

    // Automatically open the property modal for the dropped element
    this.selectSection(targetSection);

    this.adminservices.updateSection({
      sectionId: targetSection.id,
      html: targetSection.section_html,
      schema: targetSection.element_schema,
      defaultData: targetSection.default_data,
      changedData: targetSection.changed_data
    }).subscribe({
      next: (res: any) => console.log('Section updated:', res),
      error: (err) => console.error('Update error:', err)
    });
    this.cdr.detectChanges();
  }

  onSectionReorder(event: CdkDragDrop<any[]>) {
    if (event.previousIndex === event.currentIndex) return;
    this.saveHistory();
    moveItemInArray(this.middleSections, event.previousIndex, event.currentIndex);
    this.persistReorderedMiddleSections();
  }

  moveSectionUp(section: any, index: number, event?: Event) {
    if (event) event.stopPropagation();
    if (index <= 0) return;
    this.saveHistory();
    moveItemInArray(this.middleSections, index, index - 1);
    this.persistReorderedMiddleSections();
  }

  moveSectionDown(section: any, index: number, event?: Event) {
    if (event) event.stopPropagation();
    if (index >= this.middleSections.length - 1) return;
    this.saveHistory();
    moveItemInArray(this.middleSections, index, index + 1);
    this.persistReorderedMiddleSections();
  }

  persistReorderedMiddleSections() {
    const templateId = this.adminservices.getTemplateId();
    if (!templateId) return;

    const orderedIds = this.middleSections.map((s: any) => s.id);

    this.adminservices.reorderSections({
      templateId,
      orderedIds
    }).subscribe({
      next: () => {
        this.middleSections.forEach((s: any, idx: number) => {
          s.section_order = 50 + (idx + 1) * 50;
        });
        this.sections = [
          ...(this.header ? [this.header] : []),
          ...this.middleSections,
          ...(this.footer ? [this.footer] : [])
        ].sort((a: any, b: any) => a.section_order - b.section_order);
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error persisting reordered sections:', err)
    });
    this.cdr.detectChanges();
  }

  openSectionsOrderModal() {
    this.isSectionsOrderModalOpen = true;
    this.cdr.detectChanges();
  }

  closeSectionsOrderModal() {
    this.isSectionsOrderModalOpen = false;
    this.cdr.detectChanges();
  }

  getSectionDisplayName(section: any, fallbackName: string): string {
    if (section?.element_name) return section.element_name;
    const changed = section?.changed_data;
    const def = section?.default_data;
    if (changed?.heading || def?.heading) return changed?.heading || def?.heading;
    if (changed?.title || def?.title) return changed?.title || def?.title;
    if (changed?.hero_title || def?.hero_title) return changed?.hero_title || def?.hero_title;
    return fallbackName;
  }

  renderHtml(html: string, section: any): string {
    if (!html) return '';

    // If section is bound to a collection and has items, loop through them
    if (section._collectionItems && section._collectionItems.length > 0) {
      return section._collectionItems.map((item: any) => {
        const itemData = { ...section?.default_data, ...section?.changed_data, ...item.data };
        return this.renderSingleHtml(html, itemData);
      }).join('');
    }

    const data = { ...section?.default_data, ...section?.changed_data };
    return this.renderSingleHtml(html, data);
  }

  private renderSingleHtml(html: string, data: any): string {
    const regex = /(<[^>]*>)|(\{\{(.*?)\}\})/g;
    return html.replace(regex, (match: string, tag: string, placeholder: string, key: string) => {
      if (tag) {
        return tag.replace(/\{\{(.*?)\}\}/g, (m: string, k: string) => {
          const tk = k.trim();
          return data[tk] !== undefined ? data[tk] : m;
        });
      }
      if (placeholder) {
        const trimmedKey = key.trim();
        const value = data[trimmedKey] !== undefined ? data[trimmedKey] : placeholder;
        return `<span class="editable-field cursor-text inline-block min-w-[20px] min-h-[1.2em] transition-all duration-200 ease-in-out border border-transparent hover:bg-blue-500/5 hover:border-blue-500/20 hover:rounded focus:bg-white focus:outline-none" contenteditable="true" data-key="${trimmedKey}">${value}</span>`;
      }
      return match;
    });
  }

  // CMS Management Methods
  loadCollections() {
    this.adminservices.getCollections().subscribe({
      next: (res: any) => this.allCollections = res
    });
  }

  openCMS() {
    this.isCMSModalOpen = true;
    this.loadCollections();
  }

  createCollection() {
    const name = prompt('Collection Name (e.g., Blog Posts):');
    if (!name) return;
    this.adminservices.createCollection(name).subscribe({
      next: (res: any) => {
        this.allCollections.unshift(res);
        this.selectCollection(res);
      }
    });
  }

  selectCollection(col: any) {
    this.selectedCollection = col;
    this.adminservices.getCollectionItems(col.id).subscribe({
      next: (items: any) => this.collectionItems = items
    });
  }

  addCollectionItem() {
    if (!this.selectedCollection) return;
    const jsonStr = prompt('Enter item data as JSON (e.g., {"title": "Hello", "desc": "World"}):', '{"title": "New Item", "desc": "Description"}');
    if (!jsonStr) return;
    try {
      const data = JSON.parse(jsonStr);
      this.adminservices.addCollectionItem(this.selectedCollection.id, data).subscribe({
        next: (item: any) => {
          this.collectionItems.unshift(item);
          // Refresh sections bound to this collection
          this.sections.filter(s => s.collection_id === this.selectedCollection.id).forEach(s => {
            if (!s._collectionItems) s._collectionItems = [];
            s._collectionItems.unshift(item);
          });
          this.cdr.detectChanges();
        }
      });
    } catch (e) {
      alert('Invalid JSON');
    }
  }

  deleteCollectionItem(id: number) {
    if (confirm('Delete this item?')) {
      this.adminservices.deleteCollectionItem(id).subscribe({
        next: () => {
          this.collectionItems = this.collectionItems.filter(i => i.id !== id);
          this.sections.forEach(s => {
            if (s._collectionItems) {
              s._collectionItems = s._collectionItems.filter((i: any) => i.id !== id);
            }
          });
          this.cdr.detectChanges();
        }
      });
    }
  }

  bindSection(section: any, colId: any) {
    const id = colId === 'null' ? null : Number(colId);
    this.adminservices.bindSectionToCollection(section.id, id).subscribe({
      next: () => {
        section.collection_id = id;
        if (id) {
          this.adminservices.getCollectionItems(id).subscribe({
            next: (items: any) => {
              section._collectionItems = items;
              this.cdr.detectChanges();
            }
          });
        } else {
          section._collectionItems = null;
          this.cdr.detectChanges();
        }
      }
    });
  }

  onDeleteSection(section: any) {
    if (confirm('Are you sure you want to delete this section?')) {
      this.saveHistory();
      this.adminservices.deleteSection(section.id).subscribe({
        next: () => {
          this.sections = this.sections.filter(s => s.id !== section.id);
          this.middleSections = this.middleSections.filter(s => s.id !== section.id);
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Delete error:', err)
      });
    }
  }

  onDuplicateSection(section: any) {
    this.saveHistory();
    const nextOrder = this.getNextOrder(section.section_order);
    this.adminservices.duplicateSection(section.id, nextOrder).subscribe({
      next: (newSection: any) => {
        // Splice it into middleSections
        const index = this.middleSections.findIndex(s => s.id === section.id);
        if (index !== -1) {
          this.middleSections.splice(index + 1, 0, newSection);
          this.sections = [
            this.header,
            ...this.middleSections,
            this.footer
          ].sort((a, b) => a.section_order - b.section_order);
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Duplicate error:', err)
    });
  }

  isPreviewMode: boolean = false;

  previewTemplate() {
    this.isPreviewMode = true;
  }

  closePreview() {
    this.isPreviewMode = false;
  }

  renderPreviewHtml(html: string, section: any): string {
    if (!html) return '';

    // If section is bound to a collection and has items, loop through them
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

  // Image Upload & Media Library Methods
  isImageField(key: string, schema?: any): boolean {
    if (!key) return false;
    const type = schema?.[key];
    if (type === 'image') return true;
    const lk = key.toLowerCase();
    return lk.includes('image') || lk.includes('img') || lk.includes('logo') || lk.includes('avatar') || lk.includes('banner') || lk.includes('photo') || lk.includes('thumbnail') || lk.includes('icon');
  }

  loadImages(search?: string): void {
    this.isLoadingImages = true;
    this.adminservices.getImages(search).subscribe({
      next: (res: any) => {
        this.allImages = res || [];
        this.isLoadingImages = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Failed to load images:', err);
        this.isLoadingImages = false;
        this.cdr.detectChanges();
      }
    });
  }

  onSearchImages(query: string): void {
    this.imageSearchQuery = query;
    this.loadImages(query);
  }

  validateAndUploadFile(file: File, targetKey?: string): void {
    this.uploadError = '';
    this.uploadSuccess = '';

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'];
    const fileName = file.name.toLowerCase();
    const hasValidExt = allowedExts.some(ext => fileName.endsWith(ext));

    if (!allowedTypes.includes(file.type) && !hasValidExt) {
      this.uploadError = 'Unsupported format. Please upload JPG, PNG, WEBP, GIF, or SVG.';
      this.cdr.detectChanges();
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      this.uploadError = 'File exceeds maximum allowed size of 5MB.';
      this.cdr.detectChanges();
      return;
    }

    this.isUploading = true;
    this.cdr.detectChanges();

    this.adminservices.uploadImage(file).subscribe({
      next: (res: any) => {
        this.allImages.unshift(res);
        this.isUploading = false;
        this.uploadSuccess = 'Image uploaded successfully!';
        const keyToSet = targetKey || this.mediaLibraryTargetKey || this.currentEditingKey;
        if (keyToSet) {
          this.onImageSelect(keyToSet, res.url);
          this.currentEditingKey = null;
        }
        setTimeout(() => {
          this.uploadSuccess = '';
          this.cdr.detectChanges();
        }, 3000);
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.isUploading = false;
        this.uploadError = err?.error?.message || 'Upload failed. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }

  onImageUpload(event: any, targetKey?: string): void {
    const file = event.target?.files?.[0];
    if (!file) return;
    this.validateAndUploadFile(file, targetKey);
    if (event.target) event.target.value = '';
  }

  onFileDrop(event: DragEvent, targetKey?: string): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.validateAndUploadFile(file, targetKey);
    }
  }

  onFileDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile = true;
  }

  onFileDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile = false;
  }

  openMediaLibrary(targetKey?: string): void {
    this.mediaLibraryTargetKey = targetKey || null;
    this.isMediaLibraryModalOpen = true;
    this.loadImages(this.imageSearchQuery);
    this.cdr.detectChanges();
  }

  closeMediaLibrary(): void {
    this.isMediaLibraryModalOpen = false;
    this.mediaLibraryTargetKey = null;
    this.uploadError = '';
    this.uploadSuccess = '';
    this.cdr.detectChanges();
  }

  onImageSelect(key: string, url: string): void {
    this.onFieldChange(key, url);
    if (this.isMediaLibraryModalOpen) {
      this.closeMediaLibrary();
    }
  }

  clearImage(key: string): void {
    this.onFieldChange(key, '');
  }

  // Undo/Redo Logic
  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    const isCtrl = event.ctrlKey || event.metaKey;
    if (isCtrl && event.key === 'z') {
      event.preventDefault();
      this.undo();
    } else if (isCtrl && event.key === 'y') {
      event.preventDefault();
      this.redo();
    }
  }

  saveHistory() {
    const state: TemplateState = {
      sections: JSON.parse(JSON.stringify(this.sections)),
      pages: JSON.parse(JSON.stringify(this.pages)),
      tempName: this.tempName,
      currentPageId: this.currentPage?.id
    };
    this.historyService.push(state);
  }

  undo() {
    const state = this.historyService.undo();
    if (state) {
      this.applyState(state);
    }
  }

  redo() {
    const state = this.historyService.redo();
    if (state) {
      this.applyState(state);
    }
  }

  private applyState(state: TemplateState) {
    this.sections = state.sections;
    this.pages = state.pages;
    this.tempName = state.tempName;
    
    // Find current page by ID
    if (state.currentPageId) {
      this.currentPage = this.pages.find(p => p.id === state.currentPageId);
    }

    // Refresh groups (header, footer, middle)
    this.header = this.sections.find(s => s.section_type === 'header');
    this.footer = this.sections.find(s => s.section_type === 'footer');
    this.middleSections = this.sections.filter(s => s.section_type === 'other');

    // Trigger auto-save for all sections in the page to ensure sync
    // This is optional but ensures the server matches the undone state.
    this.sections.forEach(s => this.updateSubject.next(s));
    
    this.cdr.detectChanges();
  }
}
