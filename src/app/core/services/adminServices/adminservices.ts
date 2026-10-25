import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class Adminservices {
  templateId:number=0;
  templateName: string='';
  sections: any[] = [];
  private API_URL = 'http://localhost:9000/api/auth';
  constructor(private http: HttpClient) { }
  
  toolboxElememts(){
    return this.http.get(`${this.API_URL}/elementstoolbox`);
  }
  templateCategory: string = 'Business';
  templateDescription: string = '';

  createTemplate(data?: { name?: string, category?: string, description?: string }) {
    return this.http.post(`${this.API_URL}/createtemplate`, data || {});
  }
  getTemplateName() {
    return this.templateName;
  }
  setTemplateName(data: string) {
    this.templateName = data;
  }
  getTemplateCategory() {
    return this.templateCategory;
  }
  setTemplateCategory(data: string) {
    this.templateCategory = data;
  }
  getTemplateDescription() {
    return this.templateDescription;
  }
  setTemplateDescription(data: string) {
    this.templateDescription = data;
  }
  setSections(data: any) {
    this.sections = data;
  }
  getSections() {
    return this.sections;
  }
  addSection(data: any) {
    return this.http.post(`${this.API_URL}/addSection`, data);
  } 
  setTemplateId(data: number) {
    this.templateId = data;
  }
  getTemplateId() {
    return this.templateId;
  }
  updateSection(data: any) {
    return this.http.put(`${this.API_URL}/updateSection`, data);
  }
  reorderSections(data: { templateId: number, sectionId?: number, prevOrder?: number, nextOrder?: number, orderedIds?: number[] }) {
    return this.http.post(`${this.API_URL}/reorderSections`, data);
  }
  updateTemplateName(data: { templateId: number, name?: string, category?: string, description?: string }) {
    return this.http.put(`${this.API_URL}/updateTemplateName`, data);
  }
  getAllTemplates(category?: string) {
    const url = category && category !== 'All'
      ? `${this.API_URL}/getAllTemplates?category=${encodeURIComponent(category)}`
      : `${this.API_URL}/getAllTemplates`;
    return this.http.get(url);
  }
  deleteTemplate(id: number) {
    return this.http.delete(`${this.API_URL}/deleteTemplate/${id}`);
  }
  getTemplateSections(id: number) {
    return this.http.get(`${this.API_URL}/getTemplateSections/${id}`);
  }
  getTemplatePreview(id: number, pageId?: number) {
    const url = pageId 
      ? `${this.API_URL}/${id}/preview?pageId=${pageId}`
      : `${this.API_URL}/${id}/preview`;
    return this.http.get<any>(url);
  }
  addPage(data: { templateId: number, name: string, slug: string }) {
    return this.http.post(`${this.API_URL}/addPage`, data);
  }
  getPages(templateId: number) {
    return this.http.get(`${this.API_URL}/getPages/${templateId}`);
  }
  updatePage(id: number, data: { name: string, slug: string }) {
    return this.http.put(`${this.API_URL}/updatePage/${id}`, data);
  }
  deletePage(id: number) {
    return this.http.delete(`${this.API_URL}/deletePage/${id}`);
  }
  getSectionsByPage(pageId: number) {
    return this.http.get(`${this.API_URL}/getSectionsByPage/${pageId}`);
  }
  getPageBySlug(templateId: number, slug: string) {
    return this.http.get(`${this.API_URL}/getPageBySlug/${templateId}/${slug}`);
  }
  getCollections() {
    return this.http.get(`${this.API_URL}/getCollections`);
  }
  createCollection(name: string) {
    return this.http.post(`${this.API_URL}/createCollection`, { name });
  }
  getCollectionItems(id: number) {
    return this.http.get(`${this.API_URL}/getCollectionItems/${id}`);
  }
  addCollectionItem(collectionId: number, data: any) {
    return this.http.post(`${this.API_URL}/addCollectionItem`, { collectionId, data });
  }
  deleteCollectionItem(id: number) {
    return this.http.delete(`${this.API_URL}/deleteCollectionItem/${id}`);
  }
  bindSectionToCollection(sectionId: number, collectionId: number | null) {
    return this.http.post(`${this.API_URL}/bindSectionToCollection`, { sectionId, collectionId });
  }
  deleteSection(id: number) {
    return this.http.delete(`${this.API_URL}/deleteSection/${id}`);
  }
  duplicateSection(id: number, nextOrder: number | null) {
    return this.http.post(`${this.API_URL}/duplicateSection/${id}`, { nextOrder });
  }
  uploadImage(file: File) {
    const formData = new FormData();
    formData.append('image', file);
    return this.http.post(`${this.API_URL}/uploadImage`, formData);
  }
  getImages(search?: string) {
    let url = `${this.API_URL}/getImages`;
    if (search && search.trim()) {
      url += `?search=${encodeURIComponent(search.trim())}`;
    }
    return this.http.get<any[]>(url);
  }

  // User-Owned Website Management APIs
  useTemplate(templateId: number, name?: string) {
    return this.http.post<any>(`${this.API_URL}/websites/use-template`, { templateId, name });
  }

  getUserWebsites() {
    return this.http.get<any>(`${this.API_URL}/websites`);
  }

  getWebsite(id: number) {
    return this.http.get<any>(`${this.API_URL}/websites/${id}`);
  }

  getWebsiteSectionsByPage(websiteId: number, pageId: number) {
    return this.http.get<any>(`${this.API_URL}/websites/${websiteId}/pages/${pageId}/sections`);
  }

  updateWebsiteSection(websiteId: number, sectionId: number, data: any) {
    return this.http.put<any>(`${this.API_URL}/websites/${websiteId}/sections/${sectionId}`, data);
  }

  addWebsiteSection(websiteId: number, data: any) {
    return this.http.post<any>(`${this.API_URL}/websites/${websiteId}/sections`, data);
  }

  reorderWebsiteSections(websiteId: number, orderedIds: number[]) {
    return this.http.post<any>(`${this.API_URL}/websites/${websiteId}/sections/reorder`, { orderedIds });
  }

  deleteWebsiteSection(websiteId: number, sectionId: number) {
    return this.http.delete<any>(`${this.API_URL}/websites/${websiteId}/sections/${sectionId}`);
  }

  duplicateWebsiteSection(websiteId: number, sectionId: number, nextOrder?: number | null) {
    return this.http.post<any>(`${this.API_URL}/websites/${websiteId}/sections/${sectionId}/duplicate`, { nextOrder });
  }

  updateWebsiteName(websiteId: number, name: string) {
    return this.http.put<any>(`${this.API_URL}/websites/${websiteId}/name`, { name });
  }
}


