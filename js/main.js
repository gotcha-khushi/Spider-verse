const row =document.getElementById("comic-row");
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");

if (row) {
    const scrollStep =288;

    if (prevBtn){
        prevBtn.addEventListener("click", () => {
            row.scrollBy({ left:-scrollStep, behavior:"smooth"});
        });
    }

    if(nextBtn) {
        nextBtn.addEventListener("click", () => {
            row.scrollBy({ left:scrollStep, behavior: "smooth"});
        });
    }

    row.addEventListener(
        "wheel",
        (e) => {
            if(Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                const atStart = row.scrollLeft <= 0;
                const atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;

                if ((e.deltaY < 0 && !atStart) || (e.deltaY > 0 && !atEnd)) {
                    e.preventDefault();
                    row.scrollLeft += e.deltaY;
                }
            }
        },
        {passive:false}
    );
}