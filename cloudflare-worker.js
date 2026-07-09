/**
 * كود Cloudflare Worker لربط التطبيق مع Cloudflare R2
 * قم بإنشاء Worker جديد في Cloudflare وضَع هذا الكود به.
 * 
 * المتغيرات المطلوبة في إعدادات الـ Worker:
 * 1. ربط الـ R2 Bucket تحت اسم: MY_BUCKET
 * 2. متغير البيئة: R2_PUBLIC_URL (رابط الوصول العام لـ R2 Bucket الخاص بك)
 */

export default {
  async fetch(request, env) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // معالجة طلبات Preflight (OPTIONS) لـ CORS
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      const url = new URL(request.url);

      // === حذف ملف ===
      if (request.method === 'DELETE') {
        const path = url.searchParams.get('path');
        if (!path) {
          return new Response(JSON.stringify({ error: 'المسار مطلوب (path)' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json', ...corsHeaders },
          });
        }
        await env.MY_BUCKET.delete(path);
        return new Response(JSON.stringify({ success: true, message: 'تم حذف الملف بنجاح' }), {
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        });
      }

      // === رفع ملف ===
      if (request.method === 'POST') {
        const formData = await request.formData();
        const file = formData.get('file');
        const path = formData.get('path');

        if (!file || !path) {
          return new Response(
            JSON.stringify({ error: 'الملف والمسار مطلوبان' }),
            {
              status: 400,
              headers: { 'Content-Type': 'application/json', ...corsHeaders },
            }
          );
        }

        // حفظ الملف في R2 Bucket
        // الـ file هو Blob/File ويتم تمريره مباشرة
        await env.MY_BUCKET.put(path, file, {
          httpMetadata: {
            contentType: file.type,
          }
        });

        const publicUrl = env.R2_PUBLIC_URL || 'https://demo.r2.dev';
        
        return new Response(
          JSON.stringify({
            success: true,
            url: `${publicUrl}/${path}`,
          }),
          {
            headers: { 'Content-Type': 'application/json', ...corsHeaders },
          }
        );
      }

      return new Response(JSON.stringify({ error: 'العملية غير مسموح بها' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }
  },
};
