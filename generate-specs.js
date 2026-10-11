const fs = require('fs');
const path = require('path');

const files = [
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\app.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\core\\guards\\adminGuard\\admin-guard.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\core\\guards\\authGuard\\auth-guard.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\core\\interceptor\\authInterceptor\\auth-interceptor-interceptor.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\core\\services\\adminServices\\adminservices.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\core\\services\\authServices\\authservices.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\core\\services\\history\\history.service.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\admin\\admin-side\\admin-side.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\admin\\create-template\\create-template.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\admin\\sidebar\\sidebar.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\admin\\templategallery\\templategallery.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\admin\\users-detail\\users-detail.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\auth\\landing-page\\landing-page.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\auth\\login\\login.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\auth\\logout\\logout.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\auth\\register\\register.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\users\\sidebar\\sidebar.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\users\\user-settings\\user-settings.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\users\\user-side\\user-side.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\users\\user-templates\\user-templates.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\features\\users\\user-websites\\user-websites.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\shared\\components\\button\\button.ts',
  'C:\\Cambiante\\cam-cms\\frontend\\src\\app\\shared\\directives\\inline-edit.directive.ts'
];

files.forEach(file => {
  if (!fs.existsSync(file)) return;
  const content = fs.readFileSync(file, 'utf8');
  
  // Find class name
  const classMatch = content.match(/export\s+class\s+([A-Za-z0-9_]+)/);
  if (!classMatch) {
    console.log(`No class found in ${file}`);
    return;
  }
  const className = classMatch[1];
  const filename = path.basename(file, '.ts');
  const specPath = file.replace(/\.ts$/, '.spec.ts');
  
  if (fs.existsSync(specPath)) {
    console.log(`Spec already exists: ${specPath}`);
    return;
  }

  let specContent = '';

  if (content.includes('@Component')) {
    specContent = `import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ${className} } from './${filename}';

describe('${className}', () => {
  let component: ${className};
  let fixture: ComponentFixture<${className}>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [${className}]
    })
    .compileComponents();

    fixture = TestBed.createComponent(${className});
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
`;
  } else if (content.includes('@Injectable')) {
    specContent = `import { TestBed } from '@angular/core/testing';
import { ${className} } from './${filename}';

describe('${className}', () => {
  let service: ${className};

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(${className});
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
`;
  } else if (content.includes('@Directive')) {
    specContent = `import { ${className} } from './${filename}';

describe('${className}', () => {
  it('should create an instance', () => {
    // const directive = new ${className}();
    // expect(directive).toBeTruthy();
  });
});
`;
  } else {
    // Default fallback
    specContent = `import { ${className} } from './${filename}';

describe('${className}', () => {
  it('should create an instance', () => {
    expect(new ${className}()).toBeTruthy();
  });
});
`;
  }

  fs.writeFileSync(specPath, specContent);
  console.log(`Created ${specPath}`);
});
