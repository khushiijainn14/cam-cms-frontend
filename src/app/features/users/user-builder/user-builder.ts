import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DragDropModule, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { Subject, debounceTime } from 'rxjs';
import { Adminservices } from '../../../core/services/adminServices/adminservices';
import { InlineEditDirective } from '../../../shared/directives/inline-edit.directive';
import { HistoryService } from '../../../core/services/history/history.service';

@Component({
  selector: 'app-user-builder',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule, InlineEditDirective],
  templateUrl: './user-builder.html',
  styleUrl: './user-builder.css'
})

export class UserBuilder implements OnInit, OnDestroy {
  websiteId: number | null = null;
  websiteName: string = '';
  elements: any[] = [];
  sections: any[] = [];
  middleSections: any[] = [];
  header: any = null;
  footer: any = null;
  pages: any[] = [];
  currentPage: any = null;

  isLoading: boolean = true;
  loadingElements: boolean = false;
  isSaving: boolean = false;
  saveButtonText: string = 'Save Website';
  errorMessage: string = '';

  selectedSection: any = null;
  editingSection: any = null;
  isModalOpen: boolean = false;
  isPagesModalOpen: boolean = false;
  isSectionsOrderModalOpen: boolean = false;
  isPreviewModalOpen: boolean = false;

  allCollections: any[] = [];
  allImages: any[] = [];

  // Media Library & Upload States
  isUploading: boolean = false;
  uploadError: string = '';
  uploadSuccess: string = '';
  imageSearchQuery: string = '';
  isLoadingImages: boolean = false;
  isMediaLibraryModalOpen: boolean = false;
  mediaLibraryTargetKey: string | null = null;
  isDraggingFile: boolean = false;
  private updateSubject = new Subject<any>();
  private nameUpdateSubject = new Subject<string>();

  get middleDropIds(): string[] {
    return this.middleSections.map((s: any) => 'section' + s.id);
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private adminServices: Adminservices,
    private historyService: HistoryService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) {
      this.errorMessage = 'No website ID provided.';
      this.isLoading = false;
      return;
    }

    this.websiteId = Number(idParam);
    this.getToolboxElements();
    this.setupAutoSave();
    this.setupNameAutoSave();
    this.loadWebsite(this.websiteId);
    this.loadCollections();
    this.loadImages();
  }

  ngOnDestroy(): void {
    this.updateSubject.complete();
    this.nameUpdateSubject.complete();
  }

  loadWebsite(id: number): void {
    this.isLoading = true;
    this.adminServices.getWebsite(id).subscribe({
      next: (res: any) => {
        if (!res || !res.success) {
          this.errorMessage = res?.message || 'Failed to load website';
          this.isLoading = false;
          return;
        }

        this.websiteName = res.website?.name || 'My Website';
        this.pages = res.pages || [];
        if (this.pages.length > 0) {
          this.selectPage(this.pages[0], false);
        } else {
          this.processSections(res.sections || []);
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error loading website:', err);
        this.errorMessage = err?.error?.message || 'Unauthorized or website not found.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  selectPage(page: any, saveHistory: boolean = true): void {
    if (saveHistory) this.saveHistory();
    this.currentPage = page;
    this.isPagesModalOpen = false;

    if (!this.websiteId) return;

    this.adminServices.getWebsiteSectionsByPage(this.websiteId, page.id).subscribe({
      next: (res: any) => {
        this.processSections(res?.sections || []);
      },
      error: (err: any) => {
        console.error('Error fetching sections for page:', err);
      }
    });
  }

  private processSections(sections: any[]): void {
    this.sections = sections.map(s => ({
      ...s,
      changed_data: s.changed_data || {}
    }));

    this.header = this.sections.find(s => s.section_type === 'header');
    this.footer = this.sections.find(s => s.section_type === 'footer');
    this.middleSections = this.sections
      .filter(s => s.section_type === 'other')
      .sort((a, b) => Number(a.section_order) - Number(b.section_order));

    // Fetch collection items if bound
    this.sections.forEach(s => {
      if (s.collection_id) {
        this.adminServices.getCollectionItems(s.collection_id).subscribe({
          next: (items: any) => {
            s._collectionItems = items;
            this.cdr.detectChanges();
          }
        });
      }
    });

    this.cdr.detectChanges();
  }

  getToolboxElements(): void {
    this.loadingElements = true;
    this.adminServices.toolboxElememts().subscribe({
      next: (res: any) => {
        this.elements = res || [];
        this.loadingElements = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error fetching toolbox elements:', err);
        this.loadingElements = false;
        this.cdr.detectChanges();
      }
    });
  }

  setupAutoSave(): void {
    this.updateSubject.pipe(debounceTime(600)).subscribe(section => {
      if (!this.websiteId || !section) return;
      this.adminServices.updateWebsiteSection(this.websiteId, section.id, {
        html: section.section_html,
        schema: section.element_schema,
        defaultData: section.default_data,
        changedData: section.changed_data
      }).subscribe({
        next: () => console.log('Section auto-saved:', section.id),
        error: (err: any) => console.error('Auto-save error:', err)
      });
    });
  }

  setupNameAutoSave(): void {
    this.nameUpdateSubject.pipe(debounceTime(600)).subscribe(name => {
      if (!this.websiteId || !name) return;
      this.adminServices.updateWebsiteName(this.websiteId, name).subscribe({
        next: () => console.log('Website name auto-saved:', name),
        error: (err: any) => console.error('Name auto-save error:', err)
      });
    });
  }

  onNameChange(event: any): void {
    this.saveHistory();
    this.websiteName = event.target.value;
    this.nameUpdateSubject.next(this.websiteName);
  }

  saveWebsite(): void {
    if (this.isSaving) return;
    this.isSaving = true;
    this.saveButtonText = 'Saving...';

    if (this.websiteId && this.websiteName) {
      this.adminServices.updateWebsiteName(this.websiteId, this.websiteName).subscribe({
        next: () => {
          setTimeout(() => {
            this.isSaving = false;
            this.saveButtonText = 'Saved!';
            this.cdr.detectChanges();
            setTimeout(() => {
              this.saveButtonText = 'Save Website';
              this.cdr.detectChanges();
            }, 2000);
          }, 300);
        },
        error: () => {
          this.isSaving = false;
          this.saveButtonText = 'Save Website';
          this.cdr.detectChanges();
        }
      });
    }
  }

  onDrop(event: CdkDragDrop<any>, targetSection: any): void {
    if (event.previousContainer === event.container) return;
    const element = event.item.data;

    targetSection.section_html = element.html || element.section_html;
    targetSection.element_schema = element.element_schema || element.schema;
    targetSection.default_data = element.default_data;
    targetSection.element_name = element.name;
    targetSection.changed_data = targetSection.changed_data || {};

    this.saveHistory();
    this.selectSection(targetSection);

    if (this.websiteId) {
      this.adminServices.updateWebsiteSection(this.websiteId, targetSection.id, {
        html: targetSection.section_html,
        schema: targetSection.element_schema,
        defaultData: targetSection.default_data,
        changedData: targetSection.changed_data
      }).subscribe({
        next: () => console.log('Dropped section updated'),
        error: (err: any) => console.error('Error saving dropped section:', err)
      });
    }

    this.cdr.detectChanges();
  }

  addSection(section: any): void {
    if (!this.websiteId || !this.currentPage) return;
    const prevOrder = section.section_order;
    const nextOrder = this.getNextOrder(prevOrder);

    this.adminServices.addWebsiteSection(this.websiteId, {
      pageId: this.currentPage.id,
      prevOrder,
      nextOrder
    }).subscribe({
      next: (res: any) => {
        this.saveHistory();
        this.middleSections = res.middleSection || [];
        this.sections = [
          ...(this.header ? [this.header] : []),
          ...this.middleSections,
          ...(this.footer ? [this.footer] : [])
        ].sort((a: any, b: any) => a.section_order - b.section_order);
        this.cdr.detectChanges();
      },
      error: (err: any) => console.error('Error adding section:', err)
    });
  }

  onDuplicateSection(section: any): void {
    if (!this.websiteId) return;
    this.saveHistory();
    const nextOrder = this.getNextOrder(section.section_order);

    this.adminServices.duplicateWebsiteSection(this.websiteId, section.id, nextOrder).subscribe({
      next: (res: any) => {
        const newSection = res.section;
        const index = this.middleSections.findIndex(s => s.id === section.id);
        if (index !== -1) {
          this.middleSections.splice(index + 1, 0, newSection);
          this.sections = [
            ...(this.header ? [this.header] : []),
            ...this.middleSections,
            ...(this.footer ? [this.footer] : [])
          ].sort((a: any, b: any) => a.section_order - b.section_order);
        }
        this.cdr.detectChanges();
      },
      error: (err: any) => console.error('Duplicate error:', err)
    });
  }

  onDeleteSection(section: any): void {
    if (!this.websiteId) return;
    if (confirm('Are you sure you want to delete this section?')) {
      this.saveHistory();
      this.adminServices.deleteWebsiteSection(this.websiteId, section.id).subscribe({
        next: () => {
          this.sections = this.sections.filter(s => s.id !== section.id);
          this.middleSections = this.middleSections.filter(s => s.id !== section.id);
          this.cdr.detectChanges();
        },
        error: (err: any) => alert(err?.error?.message || 'Error deleting section')
      });
    }
  }

  onSectionReorder(event: CdkDragDrop<any[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    this.saveHistory();
    moveItemInArray(this.middleSections, event.previousIndex, event.currentIndex);
    this.persistReorderedMiddleSections();
  }

  moveSectionUp(section: any, index: number, event?: Event): void {
    if (event) event.stopPropagation();
    if (index <= 0) return;
    this.saveHistory();
    moveItemInArray(this.middleSections, index, index - 1);
    this.persistReorderedMiddleSections();
  }

  moveSectionDown(section: any, index: number, event?: Event): void {
    if (event) event.stopPropagation();
    if (index >= this.middleSections.length - 1) return;
    this.saveHistory();
    moveItemInArray(this.middleSections, index, index + 1);
    this.persistReorderedMiddleSections();
  }

  persistReorderedMiddleSections(): void {
    if (!this.websiteId) return;
    const orderedIds = this.middleSections.map((s: any) => s.id);

    this.adminServices.reorderWebsiteSections(this.websiteId, orderedIds).subscribe({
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
      error: (err: any) => console.error('Error persisting reordered sections:', err)
    });
  }

  openSectionsOrderModal(): void {
    this.isSectionsOrderModalOpen = true;
    this.cdr.detectChanges();
  }

  closeSectionsOrderModal(): void {
    this.isSectionsOrderModalOpen = false;
    this.cdr.detectChanges();
  }

  onInlineUpdate(section: any, event: { key: string, value: string }): void {
    if (!section) return;
    if (!section.changed_data) section.changed_data = {};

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

  selectSection(section: any): void {
    if (!section) return;
    this.selectedSection = section;
    this.editingSection = section;
    if (!this.editingSection.changed_data) {
      this.editingSection.changed_data = {};
    }
    this.isModalOpen = true;
    this.cdr.detectChanges();
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.editingSection = null;
    this.cdr.detectChanges();
  }

  onFieldChange(key: string, value: any): void {
    if (!this.editingSection) return;
    if (!this.editingSection.changed_data) this.editingSection.changed_data = {};
    this.editingSection.changed_data[key] = value;
    this.saveHistory();
    this.updateSubject.next(this.editingSection);
    this.cdr.detectChanges();
  }

  renderHtml(html: string, section: any): string {
    if (!html) return '';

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

  getSectionDisplayName(section: any, fallbackName: string): string {
    if (section?.element_name) return section.element_name;
    const changed = section?.changed_data;
    const def = section?.default_data;
    if (changed?.heading || def?.heading) return changed?.heading || def?.heading;
    if (changed?.title || def?.title) return changed?.title || def?.title;
    if (changed?.hero_title || def?.hero_title) return changed?.hero_title || def?.hero_title;
    return fallbackName;
  }

  getObjectKeys(obj: any): string[] {
    return obj ? Object.keys(obj) : [];
  }

  getNextOrder(prevOrder: number): number | null {
    const sorted = [...this.sections].sort((a: any, b: any) => a.section_order - b.section_order);
    const currentIndex = sorted.findIndex((s: any) => s.section_order === prevOrder);
    if (currentIndex === -1) return null;
    const nextSection = sorted[currentIndex + 1];
    return nextSection ? nextSection.section_order : null;
  }

  loadCollections(): void {
    this.adminServices.getCollections().subscribe({
      next: (res: any) => this.allCollections = res || []
    });
  }

  isImageField(key: string, schema: any): boolean {
    if (!key) return false;
    const type = schema?.[key];
    if (type === 'image') return true;
    const lk = key.toLowerCase();
    return lk.includes('image') || lk.includes('img') || lk.includes('logo') || lk.includes('avatar') || lk.includes('banner') || lk.includes('photo') || lk.includes('thumbnail') || lk.includes('icon');
  }

  loadImages(search?: string): void {
    this.isLoadingImages = true;
    this.adminServices.getImages(search).subscribe({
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

    this.adminServices.uploadImage(file).subscribe({
      next: (res: any) => {
        this.isUploading = false;
        this.uploadSuccess = 'Image uploaded successfully!';
        this.allImages.unshift(res);
        const keyToSet = targetKey || this.mediaLibraryTargetKey;
        if (keyToSet) {
          this.onImageSelect(keyToSet, res.url);
        }
        setTimeout(() => {
          this.uploadSuccess = '';
          this.cdr.detectChanges();
        }, 3000);
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.isUploading = false;
        this.uploadError = err?.error?.message || 'Failed to upload image. Please try again.';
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

  goBack(): void {
    this.router.navigate(['/userSide'], { queryParams: { view: 'websites' } });
  }

  previewWebsite(): void {
    this.isPreviewModalOpen = true;
  }

  closePreview(): void {
    this.isPreviewModalOpen = false;
  }

  get compiledPreviewHtml(): string {
    return this.sections.map(s => {
      if (!s.section_html) return '';
      const data = { ...s.default_data, ...s.changed_data };
      return s.section_html.replace(/\{\{(.*?)\}\}/g, (match: string, key: string) => {
        const tk = key.trim();
        return data[tk] !== undefined ? data[tk] : match;
      });
    }).join('\n');
  }

  saveHistory(): void {
    this.historyService.push({
      sections: this.sections,
      pages: this.pages,
      tempName: this.websiteName,
      currentPageId: this.currentPage?.id || null
    });
  }
}
