// Excel export: applies the current AT Connect filters and keeps a styled table.
window.exportLinkedInCSV=function(){
 const cols=['full_name','company_name','job_title','department','linkedin_url','email','phone','status','owner_name','next_follow_up','notes'];
 const labels=['Profissional','Empresa','Cargo','Área','Perfil LinkedIn','E-mail','Telefone','Etapa','Responsável','Próximo retorno','Observações'];
 const query=(document.getElementById('liFilterText')?.value||'').toLocaleLowerCase('pt-BR');
 const status=document.getElementById('liFilterStatus')?.value||'';
 const rows=(window.bfsLinkedInContacts||[]).filter(c=>{const text=[c.full_name,c.company_name,c.job_title,c.email].join(' ').toLocaleLowerCase('pt-BR');return (!query||text.includes(query))&&(!status||c.status===status);});
 const cell=value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const html='<!doctype html><html><head><meta charset="utf-8"><style>body{font:11pt Calibri,Arial;color:#211735}h1{color:#5422a0}p{color:#666}table{border-collapse:collapse;width:100%}th{background:#5b21b6;color:white;padding:9px;text-align:left;border:1px solid #4c1d95}td{border:1px solid #ddd;padding:7px;vertical-align:top}tr:nth-child(even){background:#f4efff}</style></head><body><h1>AT PROSPECT · Carteira de decisores</h1><p>Exportado em '+new Date().toLocaleString('pt-BR')+' · '+rows.length+' contatos · Filtros da tela aplicados</p><table><thead><tr>'+labels.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cols.map(k=>'<td>'+cell(r[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table></body></html>';
 const blob=new Blob(['\ufeff',html],{type:'application/vnd.ms-excel;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='AT_PROSPECT_Decisores_'+new Date().toISOString().slice(0,10)+'.xls';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Planilha Excel exportada com os filtros aplicados.');
};
