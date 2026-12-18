import { test, expect } from '@playwright/test';

test('search, run, retain invalid input, download, favorite and change locale', async ({page}) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/vi\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang','vi');
  await page.keyboard.press('Control+k');
  await page.getByRole('textbox',{name:'Tên công cụ'}).fill('JSON Formatter');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/json-formatter/);
  await page.locator('#tool-input').fill('{bad');
  await page.getByRole('button',{name:'Chạy công cụ'}).click();
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await expect(page.locator('#tool-input')).toHaveValue('{bad');
  await page.getByRole('button',{name:'Ví dụ',exact:true}).click();
  await page.getByRole('button',{name:'Chạy công cụ'}).click();
  await expect(page.getByRole('textbox',{name:'Kết quả',exact:true})).toHaveValue(/\n/);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button',{name:'Tải kết quả'}).click()]);
  expect(download.suggestedFilename()).toMatch(/^json-formatter\./);
  await page.getByRole('button',{name:/Thêm vào yêu thích/}).first().click();
  await page.goto('/vi/favorites/');
  await expect(page.getByRole('main').getByRole('link',{name:/Định dạng JSON/})).toBeVisible();
  await page.goto('/vi/tools/json-formatter/');
  await page.getByLabel('Ngôn ngữ').selectOption('ja');
  await expect(page.locator('html')).toHaveAttribute('lang','ja');
  await expect(page).toHaveURL(/\/ja\/tools\/json-formatter/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('pipeline loads a workflow and transforms Unicode locally', async ({page}) => {
  await page.goto('/en/pipeline/');
  await page.locator('input[type=file]').setInputFiles({name:'workflow.json',mimeType:'application/json',buffer:Buffer.from('{"version":1,"steps":[76,77]}')});
  await page.getByRole('textbox',{name:'Input',exact:true}).fill('Chào bạn ∙ 日本語');
  await page.getByRole('button',{name:'Run pipeline'}).click();
  await expect(page.getByRole('textbox',{name:'Output',exact:true})).toHaveValue('Chào bạn ∙ 日本語');
});

test('image codecs process real files and reject a mismatched input', async ({page}) => {
  for (const [slug, mime, input] of [
    ['image-compressor','image/jpeg','image/png'],
    ['image-resizer','image/png','image/png'],
    ['png-to-jpg','image/jpeg','image/png'],
    ['jpg-to-png','image/png','image/jpeg'],
    ['image-to-webp','image/webp','image/png'],
  ]) {
    await page.goto('/en/tools/'+slug+'/');
    await expect(page.getByRole('button',{name:'Run tool'})).toBeEnabled();
    const bytes = await page.evaluate(type => {
      const canvas=document.createElement('canvas');
      canvas.width=5;
      canvas.height=5;
      const context=canvas.getContext('2d');
      context.fillStyle='#6b44c0';
      context.fillRect(0,0,5,5);
      return canvas.toDataURL(type).split(',')[1];
    },input);
    await page.locator('input[type=file]').setInputFiles({name:input==='image/png'?'sample.png':'sample.jpg',mimeType:input,buffer:Buffer.from(bytes,'base64')});
    await page.getByRole('button',{name:'Run tool'}).click();
    await expect(page.getByRole('textbox',{name:'Output',exact:true})).toHaveValue(new RegExp('^data:'+mime+';base64,'));
  }
  await page.locator('input[type=file]').setInputFiles({name:'fake.png',mimeType:'image/png',buffer:Buffer.from('not an image')});
  await page.getByRole('button',{name:'Run tool'}).click();
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
});

test('a cached tool runs offline on a new navigation', async ({page, context}) => {
  const url='/en/tools/json-formatter/';
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.getByRole('button',{name:'Example',exact:true}).click();
  await page.getByRole('button',{name:'Run tool'}).click();
  await expect(page.getByRole('textbox',{name:'Output',exact:true})).toHaveValue(/\n/);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button',{name:'Example',exact:true}).click();
  await page.getByRole('button',{name:'Run tool'}).click();
  await expect(page.getByRole('textbox',{name:'Output',exact:true})).toHaveValue(/\n/);
});
