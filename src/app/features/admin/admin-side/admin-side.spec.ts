import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminSide } from './admin-side';

describe('AdminSide', () => {
  let component: AdminSide;
  let fixture: ComponentFixture<AdminSide>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminSide]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminSide);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
