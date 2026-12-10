import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
  buildSocialRecapData,
  parseCsvRows,
  parseLinkedInExportBytes,
  parseXExportText,
} from '@/lib/social/parsers';
import { selectRecapTemplateIds } from '@/lib/recap/generator';
import { generatePackDeck } from '@/lib/templates/packs';

function buildSyntheticLinkedInXlsx(): Uint8Array {
  const sharedStrings = [
    'Overall Performance',
    'Impressions',
    'Members reached',
    'Date',
    'Engagements',
    'Post URL',
    'Post publish date',
    'Post text',
    'https://www.linkedin.com/feed/update/urn:li:activity:123',
    'Shipped our 2026 static video recap studio today!',
  ];

  const ssXml = `<?xml version="1.0" encoding="UTF-8"?>
<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${sharedStrings.length}" uniqueCount="${sharedStrings.length}">
${sharedStrings.map((s) => `<si><t>${s}</t></si>`).join('')}
</sst>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="DISCOVERY" sheetId="1" r:id="rId1"/>
    <sheet name="ENGAGEMENT" sheetId="2" r:id="rId2"/>
    <sheet name="TOP POSTS" sheetId="3" r:id="rId3"/>
  </sheets>
</workbook>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Target="worksheets/sheet3.xml"/>
</Relationships>`;

  // Sheet 1: DISCOVERY
  const sheet1Xml = `<?xml version="1.0" encoding="UTF-8"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
    <row r="1"><c r="A1" t="s"><v>0</v></c></row>
    <row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2"><v>148200</v></c></row>
    <row r="3"><c r="A3" t="s"><v>2</v></c><c r="B3"><v>54200</v></c></row>
  </sheetData>
</worksheet>`;

  // Sheet 2: ENGAGEMENT
  const sheet2Xml = `<?xml version="1.0" encoding="UTF-8"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
    <row r="1"><c r="A1" t="s"><v>3</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>4</v></c></row>
    <row r="2"><c r="A2" t="inlineStr"><is><t>2026-03-14</t></is></c><c r="B2"><v>45000</v></c><c r="C2"><v>1200</v></c></row>
    <row r="3"><c r="A3" t="inlineStr"><is><t>2026-08-22</t></is></c><c r="B3"><v>103200</v></c><c r="C3"><v>2900</v></c></row>
  </sheetData>
</worksheet>`;

  // Sheet 3: TOP POSTS
  const sheet3Xml = `<?xml version="1.0" encoding="UTF-8"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
    <row r="1">
      <c r="A1" t="s"><v>5</v></c>
      <c r="B1" t="s"><v>6</v></c>
      <c r="C1" t="s"><v>1</v></c>
      <c r="D1" t="s"><v>7</v></c>
    </row>
    <row r="2">
      <c r="A2" t="s"><v>8</v></c>
      <c r="B2" t="inlineStr"><is><t>2026-08-22</t></is></c>
      <c r="C2"><v>62400</v></c>
      <c r="D2" t="s"><v>9</v></c>
    </row>
  </sheetData>
</worksheet>`;

  return zipSync({
    'xl/sharedStrings.xml': strToU8(ssXml),
    'xl/workbook.xml': strToU8(workbookXml),
    'xl/_rels/workbook.xml.rels': strToU8(relsXml),
    'xl/worksheets/sheet1.xml': strToU8(sheet1Xml),
    'xl/worksheets/sheet2.xml': strToU8(sheet2Xml),
    'xl/worksheets/sheet3.xml': strToU8(sheet3Xml),
  });
}

describe('Social analytics local parsers', () => {
  it('parses RFC-4180 CSV rows with quoted commas', () => {
    const rows = parseCsvRows('Date,Impressions,Text\n2026-04-01,"12,400","Hello, world!"');
    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual(['2026-04-01', '12,400', 'Hello, world!']);
  });

  it('parses LinkedIn Creator Analytics .xlsx locally using fflate', () => {
    const bytes = buildSyntheticLinkedInXlsx();
    const res = parseLinkedInExportBytes(bytes, 'Content_2026-01-01_2026-12-10.xlsx');
    expect(res.platform).toBe('linkedin');
    expect(res.totalImpressions).toBe(148200);
    expect(res.totalEngagements).toBe(4100);
    expect(res.topPostViews).toBe(62400);
    expect(res.topPostUrl).toBe('https://www.linkedin.com/feed/update/urn:li:activity:123');
    expect(res.monthlyActivity).not.toBeNull();
    expect(res.monthlyActivity?.[7]).toBe(103200); // August (index 7)
  });

  it('parses LinkedIn Shares.csv filtering to 2026 posts', () => {
    const csv = [
      'Date,ShareLink,ShareCommentary,Impressions,Engagements',
      '2025-11-12,https://linkedin.com/1,"Old 2025 post",5000,100',
      '2026-02-10,https://linkedin.com/2,"Launching v1 in 2026",18500,640',
      '2026-06-15,https://linkedin.com/3,"Deep dive on Canvas 2D",42000,1520',
    ].join('\n');
    const res = parseLinkedInExportBytes(strToU8(csv), 'Shares.csv');
    expect(res.totalPosts).toBe(2);
    expect(res.totalImpressions).toBe(60500);
    expect(res.topPostViews).toBe(42000);
    expect(res.topPostText).toContain('Deep dive on Canvas 2D');
  });

  it('parses X Analytics .csv export locally', () => {
    const csv = [
      'Post id,Date,Post text,Post Link,Impressions,Likes,Engagements,Replies,Reposts',
      '1,2026-03-04,"Built a static recap studio",https://x.com/demo/status/1,24000,620,910,48,110',
      '2,2026-09-18,"Zero-backend WebCodecs export breakdown",https://x.com/demo/status/2,88500,2450,3600,190,410',
    ].join('\n');
    const res = parseXExportText(csv, 'account_analytics_content_2026.csv');
    expect(res.platform).toBe('x');
    expect(res.totalPosts).toBe(2);
    expect(res.totalImpressions).toBe(112500);
    expect(res.totalLikes).toBe(3070);
    expect(res.totalComments).toBe(238);
    expect(res.totalReposts).toBe(520);
    expect(res.topPostViews).toBe(88500);
    expect(res.topPostText).toContain('Zero-backend WebCodecs');
  });

  it('parses official X archive data/tweets.js, keeping only 2026 original posts', () => {
    const tweetsJs = `window.YTD.tweets.part0 = [
      { "tweet": { "id_str": "1", "created_at": "Tue Jan 14 10:00:00 +0000 2025", "full_text": "Old 2025 tweet", "favorite_count": "500", "retweet_count": "20" } },
      { "tweet": { "id_str": "2", "created_at": "Mon May 11 10:00:00 +0000 2026", "full_text": "RT @someone: Retweeted post", "favorite_count": "0", "retweet_count": "100" } },
      { "tweet": { "id_str": "3", "created_at": "Wed Jul 22 14:30:00 +0000 2026", "full_text": "Open-sourced our Y2K card renderer!", "favorite_count": "1240", "retweet_count": "185" } }
    ];`;
    const res = parseXExportText(tweetsJs, 'tweets.js');
    expect(res.totalPosts).toBe(1);
    expect(res.totalLikes).toBe(1240);
    expect(res.totalReposts).toBe(185);
    expect(res.topPostText).toBe('Open-sourced our Y2K card renderer!');
  });

  it('builds unified RecapData and generates valid cards across designer packs for LinkedIn and X', () => {
    const data = buildSocialRecapData({
      platform: 'linkedin',
      handle: 'https://www.linkedin.com/in/sudiptasanki/',
      displayName: 'Sudipta Sanki',
      bio: 'Building open developer tools',
      avatarDataUrl: null,
      followers: 4200,
      totalImpressions: 185000,
      totalPosts: 52,
      totalLikes: 3800,
      totalComments: 420,
      totalReposts: 290,
      totalEngagements: 4510,
      topPostText: 'How we built 30fps static video rendering in the browser.',
      topPostViews: 64000,
      topPostUrl: null,
      monthlyActivity: [12000, 14000, 18000, 9000, 11000, 22000, 15000, 31000, 14000, 16000, 12000, 11000],
      sourceFileName: 'Content_2026.xlsx',
    });

    expect(data.platform).toBe('linkedin');
    expect(data.profile.username).toBe('sudiptasanki');
    expect(data.profile.profileUrl).toBe('https://www.linkedin.com/in/sudiptasanki');
    expect(data.busiestMonth?.value.month).toBe('August');

    const ids = selectRecapTemplateIds(data);
    expect(ids.length).toBeGreaterThanOrEqual(5);
    expect(ids).toContain('star-performer');
    expect(ids).toContain('year-in-code');

    const deck = generatePackDeck('acid-flash', data);
    expect(deck.length).toBe(ids.length);
  });
});
