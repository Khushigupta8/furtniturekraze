(function(){
	function init(w){
		var sel=w.querySelector('.beddim__select');
		if(!sel){return;}
		sel.addEventListener('change',function(){
			var o=sel.options[sel.selectedIndex];
			var h=w.querySelector('.beddim__heading');
			if(h){h.textContent=o.getAttribute('data-heading');}
			['a','b','c'].forEach(function(k){
				var cell=w.querySelector('[data-cell="'+k+'"]');
				if(cell){cell.textContent=o.getAttribute('data-'+k);}
			});
		});
	}
	document.querySelectorAll('.beddim').forEach(init);
})();
