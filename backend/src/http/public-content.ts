import type mongoose from 'mongoose';
import type { Request } from 'express';
import type { RedisServices } from '../infrastructure/redis-services.js';
import { createPublicReadCache } from '../services/public-cache.js';
import { publicPortraitReplacement } from '../services/public-portraits.js';
import { Router } from 'express';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { z } from 'zod';
import { Asset, BlogCategory, BlogPost, BoardMember, TeamMember, Certificate, GalleryItem, VideoInterview, Report, AuditReport, Setting, Project } from '../domain/models.js';
import type { UploadProvider } from '../services/uploads.js';
import { ApiError, unavailable, validate } from './errors.js';
import { canonicalVideoPattern, videoLink } from '../services/video-links.js';
import { blogReadingMinutes } from './blog-details.js';
import { focusPattern, projectWorkAreas, workAreas, workAreaSlugs } from '../domain/work-areas.js';

const short = z.string().trim().min(1).max(1000);
const https = z.url().refine(v => { try { const u = new URL(v); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; } });
export const publicSettingSchemas = {
  identity: z.object({ name: short, shortName: short, type: short, website: https, visionLine: short }),
  contact: z.object({ address: short, postalCode: short, phone: short, landline: short, emails: z.array(z.email().max(254)).max(5) }),
  socialLinks: z.object({ facebook: https.optional(), youtube: https.optional(), x: https.optional(), linkedin: https.optional(), tiktok: https.optional(), threadsHandle: short.optional() }),
  donations: z.object({ accountTitle: short, bank: short, branch: short, accountNumber: short, iban: short, jazzCash: short }),
};
export const publicQuery = z.object({ locale: z.enum(['en', 'ur']).default('en'), page: z.coerce.number().int().min(1).max(1000).default(1), limit: z.coerce.number().int().min(1).max(48).default(12), category: z.enum(['media-coverage', 'in-action']).optional(), q: z.string().trim().max(80).default('') }).strict();
export const interviewQuery = publicQuery.extend({ category: z.enum(['tv-interviews', 'media-coverage']).default('tv-interviews') });
const projectQuery = publicQuery.extend({ focusArea: z.string().trim().min(1).max(150).optional(), workArea: z.enum(workAreaSlugs).optional() });
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);
const id = z.string().regex(/^[a-fA-F0-9]{24}$/);
const missing = () => new ApiError(404, 'NOT_FOUND', 'This content is not available.');
export const publicationFilter = () => ({ publishedAt: { $ne: null, $lte: new Date() } });
export function publicBlocks(blocks: { type: string; text?: string | null; items?: string[] | null }[] | null | undefined) {
  // Images have a separate released-file contract; never expose raw asset IDs from rich text.
  return (blocks ?? []).filter(b => ['paragraph', 'heading', 'list'].includes(b.type)).map(b => ({ type: b.type, ...(b.text ? { text: b.text } : {}), ...(b.type === 'list' ? { items: b.items ?? [] } : {}) }));
}
export async function releasedAsset(assetId: mongoose.Types.ObjectId | undefined, entityType: string, entityId: mongoose.Types.ObjectId) {
  if (!assetId) return null;
  return Asset.findOne({ _id: assetId, entityType, entityId, purpose: entityType === 'Certificate' ? 'certificate' : entityType === 'AuditReport' ? 'audit' : 'content', deliveryType: 'authenticated', visibility: 'public', scanStatus: { $in: ['clean', 'type_checked'] }, claimStatus: 'claimed' }).select('format bytes width height').lean();
}
export function publicRouter(provider: UploadProvider, redis?: RedisServices, ttl = 300) {
  const router = Router();
  const cached = redis ? createPublicReadCache(redis, ttl) : async (_path: string, _query: unknown, _models: mongoose.Model<any>[], load: () => Promise<unknown>, report?: (status: 'HIT' | 'MISS' | 'BYPASS') => void) => { report?.('BYPASS'); return load(); };
  const cachedGet = (path: string | string[], schema: z.ZodType, models: mongoose.Model<any>[], load: (req: Request) => Promise<unknown>) => {
    router.get(path, async (req, res) => {
      const query = validate(schema, req.query);
      const payload = await cached(req.path, query, models, () => load(req), status => res.setHeader('X-HRPF-Public-Cache', status));
      // Browser JSON stays fresh; Redis caches only projected public data.
      res.json(payload);
    });
  };
  cachedGet('/settings/public', z.object({}).strict(), [], async req => {
    validate(z.object({}).strict(), req.query);
    const rows = await Setting.find({ key: { $in: Object.keys(publicSettingSchemas) }, visibility: 'public' }).select('key value').lean();
    const data: Record<string, unknown> = {};
    for (const row of rows) {
      const schema = publicSettingSchemas[row.key as keyof typeof publicSettingSchemas];
      const parsed = schema?.safeParse(row.value);
      if (parsed?.success) data[row.key] = parsed.data;
    }
    return ({ data });
  });
  const personView = async (row: any, locale: 'en' | 'ur', detailed = false) => ({
    name: row.name, slug: row.slug, designation: row.designation, rank: row.rank,
    bio: row.bio?.[locale] ?? '', photoAlt: row.photoAlt || row.name, photoZoom: row.photoZoom ?? 1,
    showOnBoard: row.showOnBoard !== false, showOnTeam: false,
    photo: await releasedAsset(row.photo?.assetId, 'BoardMember', row._id) ? `/api/public-assets/${row.photo.assetId}` : null,
    ...(detailed ? { sections: (row.sections ?? []).map((section: any) => ({ heading: section.heading?.[locale] ?? '', body: section.body?.[locale] ?? '' })).filter((section: any) => section.heading && section.body) } : {}),
  });
  cachedGet('/board', publicQuery, [], async req => {
    const { locale, page, limit } = validate(publicQuery, req.query);
    const filter = { isActive: true, showOnBoard: { $ne: false } };
    const [rows, total] = await Promise.all([BoardMember.find(filter).sort({ rank: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).select('name slug designation rank bio photo photoAlt photoZoom showOnBoard showOnTeam').lean(), BoardMember.countDocuments(filter)]);
    return ({ data: await Promise.all(rows.map(row => personView(row, locale))), meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  });
  cachedGet('/team', publicQuery, [], async req => {
    const { page, limit } = validate(publicQuery, req.query);
    const filter = { isActive: true };
    const [rows, total] = await Promise.all([
      TeamMember.find(filter).sort({ rank: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).select('name designation responsibilities reportingTo rank photo').lean(),
      TeamMember.countDocuments(filter),
    ]);
    const data = await Promise.all(rows.map(async row => ({
      id: String(row._id), name: row.name, designation: row.designation,
      responsibilities: row.responsibilities, reportingTo: row.reportingTo,
      photo: await releasedAsset(row.photo?.assetId, 'TeamMember', row._id) ? `/api/public-assets/${row.photo!.assetId}` : null,
    })));
    return { data, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
  });
  cachedGet('/board/:slug', publicQuery, [], async req => {
    const { locale } = validate(publicQuery, req.query);
    const row = await BoardMember.findOne({ slug: validate(slug, req.params.slug), isActive: true, showOnBoard: { $ne: false } }).select('name slug designation rank bio photo photoAlt photoZoom showOnBoard showOnTeam sections').lean();
    if (!row) throw missing();
    return ({ data: await personView(row, locale, true) });
  });
  cachedGet('/blog-categories', publicQuery, [], async req => {
    const { locale } = validate(publicQuery, req.query);
    const rows = await BlogCategory.find({ isActive: true }).sort({ sortOrder: 1, _id: 1 }).select('name slug').lean();
    return ({ data: rows.map(r => ({ slug: r.slug, name: r.name?.[locale] ?? '' })) });
  });
  const blogView = async (row: any, locale: 'en' | 'ur') => ({
    title: row.title?.[locale] ?? '', slug: row.slug, excerpt: row.excerpt?.[locale] ?? '', publishedAt: row.publishedAt,
    category: row.details?.category || 'HRPF Blogs', authorName: row.details?.authorName || 'HRPF Pakistan',
    readingMinutes: blogReadingMinutes(row), imageAlt: row.coverAlt || row.title?.[locale] || 'Blog photograph',
    image: await releasedAsset(row.cover?.assetId, 'BlogPost', row._id) ? `/api/public-assets/${row.cover.assetId}` : null,
  });
  cachedGet(['/blogs', '/news'], publicQuery, [BlogPost], async req => {
    const { locale, page, limit, q } = validate(publicQuery, req.query);
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = { locale, status: 'published' as const, reviewStatus: 'approved' as const, ...publicationFilter(), ...(q ? { [`title.${locale}`]: { $regex: escaped, $options: 'i' } } : {}) };
    const [rows, total] = await Promise.all([BlogPost.find(filter).sort({ publishedAt: -1, _id: 1 }).skip((page - 1) * limit).limit(limit).select('title slug excerpt publishedAt cover coverAlt details blocks').lean(), BlogPost.countDocuments(filter)]);
    return ({ data: await Promise.all(rows.map(r => blogView(r, locale))), meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  });
  cachedGet(['/blogs/:slug', '/news/:slug'], publicQuery, [BlogPost], async req => {
    const { locale } = validate(publicQuery, req.query);
    const row = await BlogPost.findOne({ slug: validate(slug, req.params.slug), locale, status: 'published', reviewStatus: 'approved', ...publicationFilter() }).select('title slug excerpt blocks publishedAt cover coverAlt details tags gallery documents').lean();
    if (!row) throw missing();
    const gallery = await Promise.all((row.gallery ?? []).map(async item => await releasedAsset(item.asset.assetId, 'BlogPost', row._id) ? { image: `/api/public-assets/${item.asset.assetId}`, alt: item.alt, caption: item.caption ?? '' } : null));
    const documents = await Promise.all((row.documents ?? []).map(async item => await releasedAsset(item.asset.assetId, 'BlogPost', row._id) ? { file: `/api/public-assets/${item.asset.assetId}`, label: item.label } : null));
    return ({ data: { ...await blogView(row, locale), blocks: publicBlocks(row.blocks), details: row.details ?? {}, tags: row.tags ?? [], gallery: gallery.filter(Boolean), documents: documents.filter(Boolean) } });
  });
  const projectView = async (row: any, locale: 'en' | 'ur') => ({ title: row.title?.[locale] ?? '', slug: row.slug, summary: row.summary?.[locale] ?? '', focusArea: row.focusArea, workAreas: projectWorkAreas(row), location: row.location, status: row.projectStatus, startYear: row.startYear, imageAlt: row.coverAlt || row.title?.[locale] || 'Project photograph', image: await releasedAsset(row.cover?.assetId, 'Project', row._id) ? `/api/public-assets/${row.cover.assetId}` : null });
  cachedGet('/projects', projectQuery, [Project], async req => {
    const {locale, page, limit, focusArea, workArea} = validate(projectQuery, req.query);
    const selected = workAreas.find(area => area.slug === workArea || (!workArea && focusArea && area.title.toLowerCase().replace(/’/g, "'") === focusArea.toLowerCase().replace(/’/g, "'")));
    const label = selected?.title ?? focusArea;
    const placement = selected ? { $or: [{ workAreas: selected.slug }, { workAreas: { $exists: false }, focusArea: { $regex: focusPattern(selected.title), $options: 'i' } }] }
      : label ? { workAreas: { $exists: false }, focusArea: { $regex: focusPattern(label), $options: 'i' } } : {};
    const filter = {locale, status: 'published' as const, reviewStatus: 'approved' as const, ...publicationFilter(),
      ...placement};
    const [rows, total] = await Promise.all([Project.find(filter).sort({publishedAt:-1,_id:1}).skip((page-1)*limit).limit(limit).lean(), Project.countDocuments(filter)]);
    return ({data: await Promise.all(rows.map(r => projectView(r, locale))), meta:{page,limit,total,pages:Math.ceil(total/limit)}});
  });
  cachedGet('/projects/:slug', publicQuery, [Project], async req => {
    const {locale} = validate(publicQuery, req.query);
    const row = await Project.findOne({slug:validate(slug,req.params.slug),locale,status:'published',reviewStatus:'approved',...publicationFilter()}).lean();
    if (!row) throw missing();
    const gallery = await Promise.all((row.gallery ?? []).map(async item => await releasedAsset(item.asset.assetId, 'Project', row._id) ? { image: `/api/public-assets/${item.asset.assetId}`, alt: item.alt, caption: item.caption ?? '' } : null));
    const documents = await Promise.all((row.documents ?? []).map(async item => await releasedAsset(item.asset.assetId, 'Project', row._id) ? { file: `/api/public-assets/${item.asset.assetId}`, label: item.label } : null));
    return ({data:{...await projectView(row,locale),blocks:publicBlocks(row.blocks),details:row.details ?? {},gallery:gallery.filter(Boolean),documents:documents.filter(Boolean)}});
  });
  for (const kind of ['gallery', 'reports', 'certificates', 'audit-reports'] as const) {
    cachedGet(`/${kind}`, publicQuery, [kind === 'gallery' ? GalleryItem : kind === 'reports' ? Report : kind === 'audit-reports' ? AuditReport : Certificate], async req => {
      const { locale, page, limit, category, q } = validate(publicQuery, req.query);
      const model = kind === 'gallery' ? GalleryItem : kind === 'reports' ? Report : kind === 'audit-reports' ? AuditReport : Certificate;
      const entityType = kind === 'gallery' ? 'GalleryItem' : kind === 'reports' ? 'Report' : kind === 'audit-reports' ? 'AuditReport' : 'Certificate';
      const field = kind === 'gallery' ? 'asset' : kind === 'reports' ? 'publicPdf' : 'publicFile';
      const filter = { ...publicationFilter(), ...(kind === 'gallery' ? { reviewStatus: 'approved', duplicateOf: null, ...(category ? { category } : {}), ...(q ? { [`title.${locale}`]: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } } : {}) } : { releaseReview: 'approved' }) };
      if (kind !== 'gallery') Object.assign(filter, { $expr: { $ne: [`$${field}.assetId`, { $ifNull: [kind === 'reports' ? '$restrictedOriginal.assetId' : '$original.assetId', null] }] } });
      // Join before pagination/counting: a missing, restricted or mismatched file is never listed.
      const results = await model.aggregate([
        { $match: filter }, { $lookup: { from: Asset.collection.name, let: { file: `$${field}.assetId`, entity: '$_id' }, pipeline: [{ $match: { $expr: { $and: [{ $eq: ['$_id', '$$file'] }, { $eq: ['$entityId', '$$entity'] }, { $eq: ['$entityType', entityType] }] }, purpose: kind === 'certificates' ? 'certificate' : kind === 'audit-reports' ? 'audit' : 'content', deliveryType: 'authenticated', visibility: 'public', scanStatus: { $in: ['clean', 'type_checked'] }, claimStatus: 'claimed', ...(kind === 'reports' ? { format: 'pdf' } : kind === 'audit-reports' ? { format: { $in: ['pdf', 'docx'] } } : kind === 'gallery' ? { format: { $in: ['jpg', 'jpeg', 'png', 'webp'] } } : {}) } }], as: 'released' } },
        { $match: { 'released.0': { $exists: true } } }, { $sort: kind === 'audit-reports' ? { year: -1, sortOrder: 1, _id: 1 } : { sortOrder: 1, _id: 1 } },
        { $facet: { rows: [{ $skip: (page - 1) * limit }, { $limit: limit }], count: [{ $count: 'total' }] } },
      ]);
      const result = results[0], total = result.count[0]?.total ?? 0;
      const data = result.rows.map((r: Record<string, any>) => {
        const base = { id: String(r._id), title: r.title?.[locale] ?? '', file: `/api/public-assets/${r.released[0]._id}` };
        if (kind === 'gallery') return { ...base, category: r.category, alt: r.alt?.[locale] ?? '', caption: r.caption?.[locale] ?? '', treatment: r.treatment, mediaType: r.mediaType ?? r.sourceImageType ?? 'photo', sourceName: r.sourceName ?? '', sourceUrl: https.safeParse(r.sourceUrl).success ? r.sourceUrl : '', eventDate: r.eventDate?.toISOString().slice(0,10), width: r.released[0].width, height: r.released[0].height };
        const document = { ...base, format: r.released[0].format, bytes: r.released[0].bytes, summary: r.summary?.[locale] ?? '', releaseNote: r.releaseNote?.[locale] ?? '', view: `/api/documents/${kind}/${r._id}/view`, download: kind === 'reports' ? `/api/reports/${r._id}/download` : `/api/documents/${kind}/${r._id}/download` };
        if (kind === 'audit-reports') return { ...document, reportType: r.reportType, startYear: r.startYear, year: r.year, slug: r.slug, pages: r.pages, edition: r.edition, coverageStart: r.coverageStart, coverageEnd: r.coverageEnd };
        if (kind === 'reports') return { ...document, edition: r.edition ?? 'complete', coverageStart: r.coverageStart, coverageEnd: r.coverageEnd, slug: r.slug, year: r.year, summary: r.summary?.[locale] ?? '', pages: r.pages, download: `/api/reports/${r._id}/download` };
        return { ...document, issuer: r.issuer, reference: r.reference, issuedAt: r.issuedAt, validFrom: r.validFrom, expiresAt: r.expiresAt };
      });
      return ({ data, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
    });
  }
  cachedGet('/interviews', interviewQuery, [VideoInterview], async req => {
    const { locale, page, limit, q, category } = validate(interviewQuery, req.query);
    const filter = { ...(category === 'tv-interviews' ? { $or: [{ category }, { category: { $exists: false } }] } : { category }), reviewStatus: 'approved', ...publicationFilter(), videoUrl: canonicalVideoPattern, ...(q ? { [`title.${locale}`]: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } } : {}) };
    const [rows, total] = await Promise.all([VideoInterview.find(filter).sort({ sortOrder: 1, _id: 1 }).skip((page-1)*limit).limit(limit).lean(), VideoInterview.countDocuments(filter)]);
    const data = await Promise.all(rows.map(async row => ({ id: String(row._id), category: row.category ?? 'tv-interviews', title: videoLink(row.videoUrl)?.provider === 'youtube' ? row.title?.en ?? '' : row.title?.[locale] ?? '', description: row.description?.[locale] ?? '', ...videoLink(row.videoUrl)!, sourceName: row.sourceName ?? '', eventDate: row.eventDate?.toISOString().slice(0,10), thumbnailAlt: row.thumbnailAlt ?? '', thumbnail: videoLink(row.videoUrl)?.provider === 'youtube' && /^https:\/\/i\.ytimg\.com\/vi(?:_webp)?\/[A-Za-z0-9_-]{11}\//.test(row.youtubeThumbnailUrl ?? '') ? row.youtubeThumbnailUrl! : await releasedAsset(row.thumbnail?.assetId, 'VideoInterview', row._id) ? `/api/public-assets/${row.thumbnail!.assetId}` : null })));
    return ({ data, meta: { page, limit, total, pages: Math.ceil(total/limit) } });
  });
  const stream: import('express').RequestHandler = async (req, res) => {
    const variant = req.path.startsWith('/public-assets/') ? validate(z.object({ w: z.enum(['480', '960', '1440']).optional() }).strict(), req.query).w : (validate(z.object({}).strict(), req.query), undefined);
    const documentKind = req.path.startsWith('/reports/') ? 'reports' : req.params.kind ? validate(z.enum(['reports', 'certificates', 'audit-reports']), req.params.kind) : null;
    const documentAction = documentKind ? validate(z.enum(['view', 'download']), req.params.action ?? 'download') : null;
    const isDownload = documentKind === 'reports' && documentAction === 'download';
    const value = validate(id, req.params.id);
    const document = documentKind ? await ((documentKind === 'reports' ? Report : documentKind === 'audit-reports' ? AuditReport : Certificate) as mongoose.Model<any>).findOne({ _id: value, releaseReview: 'approved', ...publicationFilter() }).lean() : null;
    const assetId = documentKind ? document?.[documentKind === 'reports' ? 'publicPdf' : 'publicFile']?.assetId : value;
    if (!assetId) throw missing();
    const asset = await Asset.findOne({ _id: assetId, deliveryType: 'authenticated', visibility: 'public', scanStatus: { $in: ['clean', 'type_checked'] }, claimStatus: 'claimed', purpose: { $in: ['content', 'certificate', 'audit'] } }).lean();
    if (!asset?.entityId || asset.purpose !== (asset.entityType === 'Certificate' ? 'certificate' : asset.entityType === 'AuditReport' ? 'audit' : 'content')) throw missing();
    if (asset.entityType === 'AuditReport' && (!['pdf', 'docx'].includes(asset.format) || asset.resourceType !== 'raw')) throw missing();
    let released = false;
    switch (asset.entityType) {
      case 'Project': released = !!await Project.exists({_id:asset.entityId,status:'published',reviewStatus:'approved',$or:[{'cover.assetId':asset._id},{'gallery.asset.assetId':asset._id},{'documents.asset.assetId':asset._id}],...publicationFilter()}); break;
      case 'BlogPost': released = !!await BlogPost.exists({_id:asset.entityId,status:'published',reviewStatus:'approved',$or:[{'cover.assetId':asset._id},{'gallery.asset.assetId':asset._id},{'documents.asset.assetId':asset._id}],...publicationFilter()}); break;
      case 'BoardMember': released = !!await BoardMember.exists({ _id: asset.entityId, isActive: true, 'photo.assetId': asset._id, showOnBoard: { $ne: false } }); break;
      case 'TeamMember': released = !!await TeamMember.exists({ _id: asset.entityId, isActive: true, 'photo.assetId': asset._id }); break;
      case 'GalleryItem': released = !!await GalleryItem.exists({ _id: asset.entityId, reviewStatus: 'approved', duplicateOf: null, 'asset.assetId': asset._id, ...publicationFilter() }); break;
      case 'VideoInterview': released = !!await VideoInterview.exists({ _id: asset.entityId, reviewStatus: 'approved', videoUrl: canonicalVideoPattern, 'thumbnail.assetId': asset._id, ...publicationFilter() }); break;
      case 'Report': released = !!await Report.exists({ _id: asset.entityId, releaseReview: 'approved', 'publicPdf.assetId': asset._id, $expr: { $ne: [{ $ifNull: ['$restrictedOriginal.assetId', null] }, asset._id] }, ...publicationFilter() }); break;
      case 'AuditReport': released = !!await AuditReport.exists({ _id: asset.entityId, releaseReview: 'approved', 'publicFile.assetId': asset._id, $expr: { $ne: [{ $ifNull: ['$original.assetId', null] }, asset._id] }, ...publicationFilter() }); break;
      case 'Certificate': released = !!await Certificate.exists({ _id: asset.entityId, releaseReview: 'approved', 'publicFile.assetId': asset._id, $expr: { $ne: [{ $ifNull: ['$original.assetId', null] }, asset._id] }, ...publicationFilter() }); break;
    }
    if (!released || (documentKind && (asset.entityType !== (documentKind === 'reports' ? 'Report' : documentKind === 'audit-reports' ? 'AuditReport' : 'Certificate') || String(asset.entityId) !== value || (documentKind === 'reports' && asset.format !== 'pdf')))) throw missing();
    const types: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
    if (!types[asset.format]) throw missing();
    if (variant && (asset.resourceType !== 'image' || asset.format === 'pdf')) throw new ApiError(400, 'INVALID_IMAGE_VARIANT', 'Only released images support thumbnails.');
    const portrait = asset.resourceType === 'image' ? await publicPortraitReplacement(asset.sha256, variant) : null;
    // Validation comes AFTER current asset and entity release checks. Even a matching
    // ETag cannot authorize withdrawn media. Private caches must revalidate every use.
    if (!documentKind && asset.resourceType === 'image') {
      const etag = `W/"${portrait?.sha256 ?? asset.sha256}-${variant ?? 'original'}-${portrait ? 'portrait-placeholder-v1' : 'webp82-v1'}"`;
      res.setHeader('Cache-Control', 'private, no-cache, must-revalidate');
      res.setHeader('ETag', etag);
      const candidates = req.get('If-None-Match')?.split(',').map(value => value.trim().replace(/^W\//, '')) ?? [];
      if (candidates.includes('*') || candidates.includes(etag.replace(/^W\//, ''))) { res.status(304).end(); return; }
    }
    if (portrait) {
      res.setHeader('Content-Type', 'image/webp');
      res.setHeader('Content-Disposition', 'inline; filename="hrpf-portrait-placeholder.webp"');
      res.setHeader('Content-Length', String(portrait.bytes.length));
      if (req.method === 'HEAD') { res.end(); return; }
      res.end(portrait.bytes); return;
    }
    const response = await provider.read(asset, variant ? { width: Number(variant) as 480 | 960 | 1440 } : undefined);
    if (!response.ok || !response.body) throw unavailable();
    res.setHeader('Content-Type', variant ? 'image/webp' : types[asset.format]!);
    res.setHeader('Content-Disposition', `${asset.format === 'docx' ? 'attachment' : documentAction === 'view' ? 'inline' : documentAction === 'download' || asset.format === 'pdf' ? 'attachment' : 'inline'}; filename="hrpf-${value}.${variant ? 'webp' : asset.format}"`);
    if (req.method === 'HEAD') { await response.body.cancel(); res.end(); return; }
    await pipeline(Readable.fromWeb(response.body as import('node:stream/web').ReadableStream), res);
    if (isDownload) await Report.updateOne({ _id: value }, { $inc: { downloadCount: 1 } });
  };
  router.get('/public-assets/:id', stream);
  router.get('/reports/:id/download', stream);
  router.get('/documents/:kind/:id/:action', stream);
  return router;
}
