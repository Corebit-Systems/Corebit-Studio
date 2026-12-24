const fs = require('fs');
const path = require('path');

const locales = ['ru', 'en', 'cnr', 'srb', 'sq'];

const dictionariesDir = path.join(__dirname, '..', 'i18n', 'dictionaries');
const outputBaseDir = path.join(__dirname, '..', 'content', 'legal');

// Ensure output directories exist
['privacy', 'cookie', 'terms'].forEach(sub => {
  fs.mkdirSync(path.join(outputBaseDir, sub), { recursive: true });
});

locales.forEach((locale) => {
  const dictPath = path.join(dictionariesDir, `${locale}.json`);
  if (!fs.existsSync(dictPath)) {
    console.error(`File not found: ${dictPath}`);
    return;
  }

  const dictContent = JSON.parse(fs.readFileSync(dictPath, 'utf-8'));
  const policies = dictContent.policies;
  
  if (!policies) {
    console.warn(`No policies found in dictionary for locale ${locale}`);
    return;
  }

  // 1. Extract policy structures
  const privacyPolicy = policies.privacy_policy;
  const cookiePolicy = policies.cookie_policy;
  const termsOfService = policies.terms_of_service;

  // Preserve the authoritative published section 5 if extracting an older dictionary.
  if (privacyPolicy && privacyPolicy.sections && !privacyPolicy.sections.some(sec => sec.title.startsWith('5.'))) {
    const current = JSON.parse(fs.readFileSync(path.join(outputBaseDir, 'privacy', locale + '.json'), 'utf-8'));
    const section5 = current.sections.find(sec => sec.title.startsWith('5.'));
    if (section5) privacyPolicy.sections.push(section5);
  }

  // 3. Write policy content files
  if (privacyPolicy) {
    fs.writeFileSync(
      path.join(outputBaseDir, 'privacy', `${locale}.json`),
      JSON.stringify(privacyPolicy, null, 2),
      'utf-8'
    );
  }
  if (cookiePolicy) {
    fs.writeFileSync(
      path.join(outputBaseDir, 'cookie', `${locale}.json`),
      JSON.stringify(cookiePolicy, null, 2),
      'utf-8'
    );
  }
  if (termsOfService) {
    fs.writeFileSync(
      path.join(outputBaseDir, 'terms', `${locale}.json`),
      JSON.stringify(termsOfService, null, 2),
      'utf-8'
    );
  }

  // 4. Update the dictionary in-place by removing large objects
  dictContent.policies = {
    privacy_title: policies.privacy_title,
    cookie_title: policies.cookie_title,
    terms_title: policies.terms_title,
    back_btn: policies.back_btn
  };

  fs.writeFileSync(dictPath, JSON.stringify(dictContent, null, 2), 'utf-8');
  console.log(`Successfully split and cleaned ${locale}.json`);
});

console.log('Extraction complete.');
