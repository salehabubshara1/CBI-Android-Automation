// spec: specs/android-automation-test-plan.md
// Existing real-Android setup and Page Object style are reused.

const {
    test,
    expect,
    _android: android
} = require('@playwright/test');

const { sites } = require('../config/sites');
const HomePage = require('../pages/HomePage');
const fs = require('fs');

let device;
let context;

test.setTimeout(120000);

test.beforeAll(async () => {
    console.log('Searching for Android device...');

    const devices = await android.devices();

    if (devices.length === 0) {
        throw new Error('No real Android device connected. Check ADB.');
    }

    device = devices[0];
    console.log('Connected to:', device.model());
    console.log('Device serial:', device.serial());

    await device.shell('am force-stop com.android.chrome');
    context = await device.launchBrowser();

    fs.mkdirSync('screenshots', { recursive: true });
    console.log('Real Android Chrome launched');
});

test.afterAll(async () => {
    if (context) {
        await context.close();
    }

    if (device) {
        await device.close();
    }

    console.log('Android connection closed');
});

async function runOnAndroid(site, action) {
    if (!context) {
        throw new Error('Android browser context unavailable');
    }

    const page = await context.newPage();
    const homePage = new HomePage(page);

    try {
        await action(page, homePage, site);
    } catch (error) {
        console.error(`FAIL: ${site.name}`, error.message);

        const fileName = site.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');

        await page.screenshot({
            path: `screenshots/${fileName}-additional-test-error.png`
        }).catch(() => {});

        throw error;
    } finally {
        await page.close().catch(() => {});
    }
}

function findSite(name) {
    const site = sites.find(item => item.name === name);

    if (!site) {
        throw new Error(`Site not configured: ${name}`);
    }

    return site;
}

async function visibleNavigation(page) {
    const navigation = page.locator(
        '.navigation-modal__class:visible, ' +
        '[role="dialog"]:visible, ' +
        '.m-modal-manager__open-modals:visible'
    ).first();

    return navigation;
}

// =====================================
// 1. SEARCH RESULTS STATE - ALL 4 SITES
// =====================================

for (const site of sites) {
    test(
        `${site.name} - Search Results State on Real Android`,
        async () => {
            await runOnAndroid(site, async (page, homePage) => {
                await homePage.open(site.url);
                await homePage.searchForProduct('pillow');

                const resultURL = new URL(page.url());
                expect(resultURL.hostname).toBe(new URL(site.url).hostname);
                expect(resultURL.pathname).toBe('/ProductSearch2');
                expect(resultURL.searchParams.get('searchTerm')).toBe('pillow');

                await expect(page.locator('body')).toBeVisible();

                const productState = page.locator(
                    'a[href*="/product/"]:visible, ' +
                    '[class*="product-card"]:visible, ' +
                    '[class*="product-item"]:visible, ' +
                    '[class*="search-result"]:visible'
                );

                const noResultsState = page.getByText(
                    /no (?:products|results|matches)|did not match|0 results|sorry/i
                ).first();

                await expect
                    .poll(async () => {
                        return (await productState.count()) > 0 ||
                            await noResultsState.isVisible();
                    }, { timeout: 30000 })
                    .toBe(true);

                await homePage.takeScreenshot(
                    `${site.name}-additional-search-state`
                );
            });
        }
    );
}

// =====================================
// 2. ANDROID BACK NAVIGATION - ALL 4 SITES
// =====================================

for (const site of sites) {
    test(
        `${site.name} - Back Navigation on Real Android`,
        async () => {
            await runOnAndroid(site, async (page, homePage) => {
                await homePage.open(site.url);
                await homePage.searchForProduct('pillow');

                expect(new URL(page.url()).pathname).toBe('/ProductSearch2');

                await page.goBack({
                    waitUntil: 'domcontentloaded',
                    timeout: 60000
                });

                await expect.poll(() => {
                    return new URL(page.url()).hostname;
                }, { timeout: 30000 }).toBe(new URL(site.url).hostname);

                await expect(page.locator('body')).toBeVisible();
                expect((await page.title()).trim().length).toBeGreaterThan(0);

                await homePage.takeScreenshot(
                    `${site.name}-additional-back-navigation`
                );
            });
        }
    );
}

// =====================================
// 3. MOBILE MENU CLOSE/REOPEN - ALL 4 SITES
// =====================================

for (const site of sites) {
    test(
        `${site.name} - Close and Reopen Mobile Menu on Real Android`,
        async () => {
            await runOnAndroid(site, async (page, homePage) => {
                await homePage.open(site.url);
                await homePage.openMobileMenu();

                const navigation = await visibleNavigation(page);
                await expect(navigation).toBeVisible({ timeout: 15000 });

                const closeButton = page.locator(
                    'button[aria-label*="close" i]:visible, ' +
                    '.modal-close:visible, ' +
                    '.m-modal-close:visible, ' +
                    '[data-action="close"]:visible'
                ).first();

                if (await closeButton.isVisible()) {
                    await closeButton.click();
                } else {
                    const toggle = site.name === 'Garnet Hill'
                        ? page.locator('.header-nav-btn[aria-expanded="true"]:visible').first()
                        : page.locator('#shop-nav-button button.is__shop-menu:visible').first();

                    await toggle.click({ timeout: 10000 });
                }

                await expect
                    .poll(async () => {
                        return await visibleNavigation(page).isVisible().catch(() => false);
                    }, { timeout: 15000 })
                    .toBe(false);

                await homePage.openMobileMenu();

                await expect(await visibleNavigation(page)).toBeVisible({
                    timeout: 15000
                });

                expect(new URL(page.url()).hostname)
                    .toBe(new URL(site.url).hostname);

                await homePage.takeScreenshot(
                    `${site.name}-additional-menu-reopened`
                );
            });
        }
    );
}
