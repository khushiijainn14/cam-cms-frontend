import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UserSidebar } from './sidebar';

describe('UserSidebar', () => {
  let component: UserSidebar;
  let fixture: ComponentFixture<UserSidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserSidebar],
      providers: [provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserSidebar);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
