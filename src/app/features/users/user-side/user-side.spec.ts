import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserSide } from './user-side';

describe('UserSide', () => {
  let component: UserSide;
  let fixture: ComponentFixture<UserSide>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserSide]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserSide);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
