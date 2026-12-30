import { elasticDataset, englishDatasetPages } from './elastic-datasets.mjs'
import { withEnglish } from './theme/english/build.mjs'
import { analyticsScript } from './theme/analytics.mjs'
import { preprocessing, learning, benchmarks, parentPage } from './theme/directory.mjs'
import { defineConfig } from 'vitepress'
const origin = 'https://ai.bussei.jp'
const description = 'arXivの研究動向と材料の物性を可視化。二元系状態図、非晶質合金、軟磁性材料、結晶の弾性特性を検索し、選んだデータをCSVで取得できます。'
const cover = '/images/home-b.webp'
export default defineConfig(withEnglish({
  vite:{build:{sourcemap:false}},
  buildEnd(site){
    englishDatasetPages(site.outDir)
  },
  title:'Data & AI | Bussei.jp',lang:'ja-JP',description,srcDir:'src',cleanUrls:true,
  lastUpdated: true,
  sitemap:{hostname:origin},
  head:[
    ['script', {}, analyticsScript(origin)],
    ['style',{},':root{--cover:url("'+cover+'")}'],
    ['link',{rel:'icon',type:'image/svg+xml',href:'/bussei.svg'}],
    ['meta',{property:'og:type',content:'website'}],
    ['meta',{property:'og:site_name',content:'Data & AI | Bussei.jp'}],
    ['meta',{property:'og:image',content:origin+cover}]
  ],
  transformPageData({relativePath, frontmatter}) {
    const key = relativePath.replace(/\.md$/, '')
    const entry = key === 'elastic-2015' ? 'elastic' : key
    const [anchor, text, rows] = parentPage(entry)
    // parentPage defaults to research even for pages outside the directory.
    if (anchor !== 'catalog' && !rows.some(([id]) => id === entry)) return
    frontmatter.parents = [{ text, link: '/#' + anchor }]
    if (key === 'elastic-2015') frontmatter.parents.push({ text: '無機結晶の弾性特性', link: '/elastic' })
  },
  transformHead({pageData}) {
    if(pageData.isNotFound) return [['meta',{name:'robots',content:'noindex'}]]
    const url=origin+'/'+pageData.relativePath.replace(/^(index)?\.md$|\.md$/,'')
    const tags:any[]=[
      ['link',{rel:'canonical',href:url}],
      ['meta',{property:'og:url',content:url}],
      ['meta',{property:'og:title',content:pageData.title||'Data & AI | Bussei.jp'}],
      ['meta',{property:'og:description',content:pageData.description||description}]
    ]
    const dataset = elasticDataset(pageData.relativePath)
    if(dataset) tags.push(['script',{type:'application/ld+json'},JSON.stringify(dataset)])
    return tags
  },
  themeConfig:{
    siteTitle:'Data & AI',
    search:{provider:'local',options:{
      _render(src,env,md){
        const body=md.render(src,env)
        const {title,description,search}=env.frontmatter||{}
        if(search===false)return ''
        if(!title||/<h1\b/.test(body))return body
        const terms=[...new Intl.Segmenter('ja',{granularity:'word'}).segment(title+' '+description)].filter(x=>x.isWordLike).map(x=>x.segment)
        return md.render('# '+title+'\n\n'+description+' '+terms.join(' ')) + body
      },
      locales:{root:{translations:{button:{buttonText:'データを検索',buttonAriaLabel:'データを検索'},modal:{noResultsText:'該当するページがありません',resetButtonTitle:'検索語を消去',footer:{selectText:'選択',navigateText:'移動',closeText:'閉じる'}}}}}
    }},
    nav:[{text:'ホーム',link:'/'},{text:'データベース',link:'/#catalog'},{text:'前処理',items:preprocessing.map(([key,text])=>({text,link:'/'+key}))},{text:'機械学習',items:learning.map(([key,text])=>({text,link:'/'+key}))},{text:'ベンチマーク',items:benchmarks.map(([key,text])=>({text,link:'/'+key}))},{text:'その他',items:[{ text: 'LLM のよくある質問', link: 'https://llm.bussei.jp/faq/' },{text:'このサイトについて',link:'/about'},{text:'プライバシーポリシー',link:'/privacy'},{text:'お問い合わせ',link:'https://bussei.jp/contact'}]}],
    outline:{label:'目次'},returnToTopLabel:'ページ上部へ',
    busseiLinks:[
      {icon:'x',link:'https://x.com/antimeron'},
      {icon:'github',link:'https://github.com/rd070672/ai.bussei'}
    ],
  }
}))
