import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Templategallery } from './templategallery';

describe('Templategallery', () => {
  let component: Templategallery;
  let fixture: ComponentFixture<Templategallery>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Templategallery]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Templategallery);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
