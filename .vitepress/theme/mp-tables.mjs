// Keep benchmark cohorts and newer MP calculations as separate selections.
export const mpTables={
 mpDielectric:{file:'mpDielectric',name:'比誘電率',page:'dielectric',target:'epsilon_static',note:'静的比誘電率は電子とイオンの応答を含みます。'},
 piezo:{file:'mpPiezo',name:'圧電応力定数',page:'piezo',target:'e_ij_max_C_m2',note:'e_ij_max は圧電応力定数の最大値です。圧電ひずみ定数 d とは単位が異なります。'},
 'magnetic-order':{file:'mpMagnetic',name:'二元化合物の磁気モーメント',page:'magnetic-order',target:'moment_muB_fu',note:'磁気秩序が不明な構造を除外しています。正味のモーメントが小さくても、局所モーメントを持つ場合があります。'},
 mpElastic:{file:'mpElastic',name:'無機結晶の弾性率',page:'elastic',target:'K_VRH_GPa',note:'体積・せん断弾性率がともに正の構造について、VRH平均からヤング率とポアソン比を算出しました。'}
}
export const mpLabel='Materials Project 2026.09.28'
export const layerTables={
 jarvis2d:['JARVIS 単層','JARVIS_ID','formula','space_group','symbol','formation_eV_atom','exfoliation_meV_atom','gap_eV','moment_muB_cell','nsites','gap_mBJ_eV','gap_HSE_eV'],
 mc2d:['Materials Cloud 単層','UUID','formula','space_group','symbol','binding_rVV10_meV_A2','binding_DF2_C09_meV_A2','gap_eV','elements_n','nsites']
}
export const fieldNames={
 gap_eV:'バンドギャップ（eV）',formation_eV_atom:'形成エネルギー（eV/atom）',nsites:'セルの原子数',elements_n:'元素数',
 density_g_cm3:'密度（g/cm³）',volume_per_atom_A3:'原子体積（Å³）',space_group:'空間群番号',
 epsilon_static:'静的比誘電率',epsilon_electronic:'電子寄与',epsilon_ionic:'イオン寄与',e_ij_max_C_m2:'最大圧電応力定数（C/m²）',
 K_VRH_GPa:'体積弾性率（GPa）',G_VRH_GPa:'せん断弾性率（GPa）',young_modulus_GPa:'ヤング率（GPa）',
 poisson_ratio:'ポアソン比',moment_muB_fu:'磁気モーメント（μB/f.u.）',ordering:'磁気秩序'
}
