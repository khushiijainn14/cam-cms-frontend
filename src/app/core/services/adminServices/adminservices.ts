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
  createTemplate(){
    return this.http.post(`${this.API_URL}/createtemplate`,{})
  }
  getTemplateName(){
    return this.templateName ;
  }
  setTemplateName(data: string){
   this.templateName=data ;
  }
  setSections(data: any){
    this.sections=data;
  }
  getSections(){
    return this.sections;
  }
  addSection(data: any){
    // console.log(data);
    return this.http.post(`${this.API_URL}/addSection`,data);
  } 
  setTemplateId(data:number){
    this.templateId=data;
  }
  getTemplateId()
  {
    return this.templateId;
  }
  updateSection(data: any) {
    return this.http.put(`${this.API_URL}/updateSection`, data);
  }
  reorderSections(data: { templateId: number, sectionId?: number, prevOrder?: number, nextOrder?: number, orderedIds?: number[] }) {
    return this.http.post(`${this.API_URL}/reorderSections`, data);
  }
  updateTemplateName(data: { templateId: number, name: string }) {
    return this.http.put(`${this.API_URL}/updateTemplateName`, data);
  }
  getAllTemplates() {
    return this.http.get(`${this.API_URL}/getAllTemplates`);
  }
  deleteTemplate(id: number) {
    return this.http.delete(`${this.API_URL}/deleteTemplate/${id}`);
  }
  getTemplateSections(id: number) {
    return this.http.get(`${this.API_URL}/getTemplateSections/${id}`);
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
  getImages() {
    return this.http.get(`${this.API_URL}/getImages`);
  }
}

