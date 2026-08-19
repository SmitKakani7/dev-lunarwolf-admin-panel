const fs = require('fs');
const path = require('path');

const filesToProcess = [
  "src/routes/youtube/addyoutubeVideo/addyoutubeVideo.module.scss",
  "src/routes/withdrawRequests/statusModal/statusModal.module.scss",
  "src/routes/withdrawRequests/settingsModal/settingsModal.module.scss",
  "src/routes/utility/whoweareSection/deleteWhoweare/deleteWhoweare.module.scss",
  "src/routes/utility/whoweareSection/addWhoweare/addWhoweare.module.scss",
  "src/routes/utility/emailModal/emailModal.module.scss",
  "src/routes/utility/bannerSection/deleteBanner/deleteBanner.module.scss",
  "src/routes/utility/bannerSection/addBanner/addBanner.module.scss",
  "src/routes/user/userDetailsModal/userDetailsModal.module.scss",
  "src/routes/user/statusModal/status.module.scss",
  "src/routes/user/editUserDetails/editUserDetails.module.scss",
  "src/routes/user/deleteUser/deleteUser.module.scss",
  "src/routes/upload-certificate/deleteModal/deleteModal.module.scss",
  "src/routes/upload-certificate/addCertificate/addCertificate.module.scss",
  "src/routes/footer-images/addFooterImage/addFooterImage.module.scss",
  "src/routes/coupons/deleteCoupon/deleteCoupon.module.scss",
  "src/routes/courses/detailCourseView/detailCourseView.module.scss",
  "src/routes/courses/deleteCourse/deleteCourse.module.scss",
  "src/routes/courses/createCourse/createCourse.module.scss",
  "src/routes/coupons/addDiscountCoupon/addDiscountCoupon.module.scss",
  "src/routes/centers/deleteCenter/deleteCenter.module.scss",
  "src/routes/centers/addCenter/addCenter.module.scss",
  "src/routes/centers/centerDetailsModal/centerDetailsModal.module.scss",
  "src/routes/blogs/deleteBlog/deleteBlog.module.scss",
  "src/routes/certificate/addUserModal/addUserModal.module.scss",
  "src/routes/blog-categories/addBlogCategory/addBlogCategory.module.scss",
  "src/routes/blog-categories/deleteBlogCategory/deleteBlogCategory.module.scss",
  "src/routes/blogs/addBlog/addBlog.module.scss",
  "src/routes/algobots/addAlgobot/addAlgobot.module.scss",
  "src/routes/algobots/deleteAlgobot/deleteAlgobot.module.scss",
  "src/routes/withdrawRequests/CryptoChainModal/CryptoChainModal.module.scss"
];

const workspacePath = 'c:\\rejoice2026\\TradeGuru-admin\\TradeGuru-admin-panel';

const colorMap = [
  { match: /background:\s*#000000;/gi, replace: "background: #fff;" },
  { match: /background:\s*#000;/gi, replace: "background: #fff;" },
  { match: /background:\s*#1[cC]1[cC]1[cC];/gi, replace: "background: #f5f5f5;" },
  { match: /background:\s*#232323;/gi, replace: "background: #eaeaea;" },

  // Input fields or profile backgrounds inside modal like `background: rgba(255, 255, 255, 0.05);` => #F5F5F5
  { match: /background:\s*rgba\(255,\s*255,\s*255,\s*0\.05\);/gi, replace: "background: #f5f5f5;" },
  { match: /background:\s*rgba\(255,\s*255,\s*255,\s*0\.1\);/gi, replace: "background: #fff;" },

  // Specific to borders
  { match: /border:\s*1px\s+solid\s+#313131;/gi, replace: "border: 1px solid #e0e0e0;" },
  { match: /border-right:\s*1px\s+solid\s+#313131;/gi, replace: "border-right: 1px solid #e0e0e0;" },
  { match: /border-bottom:\s*1px\s+solid\s+#313131;/gi, replace: "border-bottom: 1px solid #e0e0e0;" },
  { match: /border-top:\s*1px\s+solid\s+#313131;/gi, replace: "border-top: 1px solid #e0e0e0;" },
  { match: /border:\s*1px\s+solid\s+(rgba\(255,\s*255,\s*255,\s*0\.2\)|rgba\(255,255,255,0\.2\));/gi, replace: "border: 1px solid #e0e0e0;" },

  // Text colors
  { match: /color:\s*#fff;/gi, replace: "color: #000;" },
  { match: /color:\s*#FFF;/gi, replace: "color: #000;" },
  { match: /color:\s*#f5f5f5;/gi, replace: "color: #000;" },
  { match: /color:\s*#F5F5F5;/gi, replace: "color: #000;" },
  { match: /color:\s*#b6b6b6;/gi, replace: "color: #4a4a4a;" },
  { match: /color:\s*#B6B6B6;/gi, replace: "color: #4a4a4a;" },

  // Filter for backdrop modal: background: rgba(255, 255, 255, 0.04);
  { match: /background:\s*rgba\(255,\s*255,\s*255,\s*0\.04\);/gi, replace: "background: rgba(0, 0, 0, 0.4);" },
];

for (const file of filesToProcess) {
  const fullPath = path.join(workspacePath, file);
  if (!fs.existsSync(fullPath)) {
    console.log(`Not found: ${file}`);
    continue;
  }
  let content = fs.readFileSync(fullPath, 'utf-8');
  let originalContent = content;

  for (const { match, replace } of colorMap) {
    content = content.replace(match, replace);
  }

  // Restore close buttons or specific buttons that should remain white
  // Look for .remove blocks and restore color: #000; to color: #fff;
  content = content.replace(/(\.remove\s*\{[^}]*?background:\s*#eb4335[^}]*?color:\s*)#000(;$|;[^}]*\})/gi, "$1#fff$2");

  if (content !== originalContent) {
    fs.writeFileSync(fullPath, content, 'utf-8');
    console.log(`Updated: ${file}`);
  }
}
