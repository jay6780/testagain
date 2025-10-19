// Local-only runner using full Puppeteer for Windows dev
const puppeteer = require('puppeteer');

async function run() {
	const browser = await puppeteer.launch({ headless: false });
	const page = await browser.newPage();
	await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

	const url = process.env.SCRAPE_URL || 'https://batibot.org/load_more_random.php?start=0&limit=20';
	await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
	await page.waitForTimeout(3000);

	const videos = await page.evaluate(() => {
		const out = [];
		const videoElements = document.querySelectorAll('video, iframe');
		videoElements.forEach(video => {
			let title = video.getAttribute('title') || video.getAttribute('alt') || video.getAttribute('data-title') ||
				video.closest('div')?.getAttribute('data-title') ||
				video.closest('article')?.querySelector('h1, h2, h3, h4, h5, h6')?.innerText?.trim() ||
				video.closest('div')?.querySelector('h1, h2, h3, h4, h5, h6')?.innerText?.trim();
			const videoUrl = video.src || video.getAttribute('src');
			const thumbnail = video.poster || video.getAttribute('poster');
			if (videoUrl && thumbnail && title) out.push({ type: video.tagName, videoUrl, thumbnail, title });
		});
		const containers = document.querySelectorAll('div, article, section');
		containers.forEach(container => {
			const videoUrl = container.getAttribute('data-video-url') || container.getAttribute('data-video') || container.querySelector('a')?.href;
			const thumbnail = container.getAttribute('data-thumbnail') || container.getAttribute('data-poster') || container.querySelector('img')?.src;
			let title = container.getAttribute('data-title') || container.getAttribute('title') || container.getAttribute('aria-label') ||
				container.querySelector('h1, h2, h3, h4, h5, h6')?.innerText?.trim() ||
				container.querySelector('[class*="title"], [class*="name"], [class*="heading"]')?.innerText?.trim() ||
				container.querySelector('img')?.getAttribute('alt') ||
				container.querySelector('a')?.getAttribute('title');
			if (videoUrl && thumbnail && title) out.push({ type: 'container', videoUrl, thumbnail, title });
		});
		return out;
	});

	console.log(JSON.stringify({ count: videos.length, videos }, null, 2));
	await browser.close();
}

run().catch(err => {
	console.error(err);
	process.exit(1);
});


