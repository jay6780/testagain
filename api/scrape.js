const chromium = require('@sparticuz/chromium');
const puppeteer = require('puppeteer-core');

// Extract videos from a page context
async function extractVideosFromPage(page) {
	return await page.evaluate(() => {
		const videos = [];

		const videoElements = document.querySelectorAll('video, iframe');
		videoElements.forEach(video => {
			let title = video.getAttribute('title') ||
					video.getAttribute('alt') ||
					video.getAttribute('data-title') ||
					video.closest('div')?.getAttribute('data-title') ||
					video.closest('article')?.querySelector('h1, h2, h3, h4, h5, h6')?.innerText?.trim() ||
					video.closest('div')?.querySelector('h1, h2, h3, h4, h5, h6')?.innerText?.trim();

			const videoUrl = video.src || video.getAttribute('src');
			const thumbnail = video.poster || video.getAttribute('poster');

			if (videoUrl && thumbnail && title) {
				videos.push({
					type: video.tagName,
					videoUrl,
					thumbnail,
					title
				});
			}
		});

		const containers = document.querySelectorAll('div, article, section');
		containers.forEach(container => {
			const videoUrl = container.getAttribute('data-video-url') ||
					container.getAttribute('data-video') ||
					container.querySelector('a')?.href;

			const thumbnail = container.getAttribute('data-thumbnail') ||
					container.getAttribute('data-poster') ||
					container.querySelector('img')?.src;

			let title = container.getAttribute('data-title') ||
					container.getAttribute('title') ||
					container.getAttribute('aria-label') ||
					container.querySelector('h1, h2, h3, h4, h5, h6')?.innerText?.trim() ||
					container.querySelector('[class*="title"], [class*="name"], [class*="heading"]')?.innerText?.trim() ||
					container.querySelector('img')?.getAttribute('alt') ||
					container.querySelector('a')?.getAttribute('title');

			if (videoUrl && thumbnail && title) {
				videos.push({
					type: 'container',
					videoUrl,
					thumbnail,
					title
				});
			}
		});

		return videos;
	});
}

async function simpleVideoScraper(url) {
	const browser = await puppeteer.launch({
		args: chromium.args,
		defaultViewport: chromium.defaultViewport,
		executablePath: await chromium.executablePath(),
		headless: chromium.headless,
		ignoreHTTPSErrors: true,
	});

	let page;
	try {
		page = await browser.newPage();
		await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

		await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

		await page.waitForTimeout(3000);

		const videoData = await extractVideosFromPage(page);
		const filtered = videoData.filter(item => item.videoUrl && item.thumbnail && item.title);
		return filtered;
	} finally {
		if (page) {
			try { await page.close(); } catch (_) {}
		}
		await browser.close();
	}
}

module.exports = async (req, res) => {
	const url = req.query.url || 'https://batibot.org/load_more_random.php?start=0&limit=20';
	let videos = [];
	try {
		videos = await simpleVideoScraper(url);
		res.setHeader('Cache-Control', 'no-store');
		res.status(200).json({ count: videos.length, videos });
	} catch (error) {
		console.error('Scrape error:', error);
		res.status(500).json({ error: 'Scraping failed', details: String(error && error.message || error) });
	}
};


