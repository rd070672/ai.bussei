import { build } from 'esbuild'
import { withEnglish } from './theme/english/build.mjs'
import { analyticsScript } from './theme/analytics.mjs'
import { preprocessing, learning, benchmarks } from './theme/directory.mjs'
import { defineConfig } from 'vitepress'
const origin = 'https://ai.bussei.jp'
const description = 'arXivの研究動向と材料の物性を可視化。二元系状態図、非晶質合金、軟磁性材料、結晶の弾性特性を検索し、選んだデータをCSVで取得できます。'
const cover = '/images/home-b.webp'
export default defineConfig(withEnglish({
  async buildEnd(site){
    await build({stdin:{contents:"import {analyze} from './.vitepress/theme/ml-math.mjs';process.stdout.write(JSON.stringify(analyze(JSON.parse(require('node:fs').readFileSync(0,'utf8')))))",resolveDir:process.cwd()},
      platform:'node',target:'node18',bundle:true,minify:true,legalComments:'eof',banner:{js:'// Bussei ML'},outfile:site.outDir+'/notebook-engine.cjs'})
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
  transformHead({pageData}) {
    if(pageData.isNotFound) return [['meta',{name:'robots',content:'noindex'}]]
    const url=origin+'/'+pageData.relativePath.replace(/^(index)?\.md$|\.md$/,'')
    const tags:any[]=[
      ['link',{rel:'canonical',href:url}],
      ['meta',{property:'og:url',content:url}],
      ['meta',{property:'og:title',content:pageData.title||'Data & AI | Bussei.jp'}],
      ['meta',{property:'og:description',content:pageData.description||description}]
    ]
    if(url===origin+'/elastic') tags.push(['script',{type:'application/ld+json'},JSON.stringify({
      '@context':'https://schema.org','@type':'Dataset',name:'無機結晶の弾性特性',description:'無機結晶1,181件の弾性特性とクラスタ分類',url,
      isBasedOn:['https://doi.org/10.5061/dryad.h505v','https://doi.org/10.6084/m9.figshare.7108787.v2'],
      citation:'https://doi.org/10.1038/sdata.2015.9',
      variableMeasured:['Bulk modulus','Shear modulus','Poisson ratio','Universal elastic anisotropy'],
      distribution:['csv','json'].map(ext=>({'@type':'DataDownload',encodingFormat:ext==='csv'?'text/csv':'application/json',contentUrl:origin+'/data/elastic.'+ext}))
    })])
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
    nav:[{text:'ホーム',link:'/'},{text:'データベース',link:'/#catalog'},{text:'前処理',items:preprocessing.map(([key,text])=>({text,link:'/'+key}))},{text:'機械学習',items:learning.map(([key,text])=>({text,link:'/'+key}))},{text:'ベンチマーク',items:benchmarks.map(([key,text])=>({text,link:'/'+key}))},{text:'その他',items:[{text:'このサイトについて',link:'/about'},{text:'プライバシーポリシー',link:'/privacy'},{text:'お問い合わせ',link:'https://bussei.jp/contact'}]}],
    outline:{label:'目次'},returnToTopLabel:'ページ上部へ',
    busseiLinks:[{icon:'x',link:'https://x.com/antimeron'},{icon:'github',link:'https://github.com/rd070672/ai.bussei'}],
  }
}))
