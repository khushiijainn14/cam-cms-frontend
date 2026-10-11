import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AdminSide } from './admin-side';

describe('AdminSide', () => {
  let component: AdminSide;
  let fixture: ComponentFixture<AdminSide>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminSide],
      providers: [provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminSide);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
