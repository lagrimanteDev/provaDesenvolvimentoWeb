import "dotenv/config";
import express, { type Request, type Response } from "express";
import cors from "cors";
import db from "./db";
import { movieSchema } from "./schemas/movieSchema";
import { validate } from "./middlewares/validate";
import { title } from "process";

interface MovieRow {
  id: number;
  title: string;
  director: string;
  year: number;
  genre: string;
  watched: number | boolean;
}

interface Movie {
  id: number;
  title: string;
  director: string;
  year: number;
  genre: string;
  watched: boolean;
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// O driver mysql2 devolve BOOLEAN/TINYINT(1) como 0/1 — normalizamos
// para true/false antes de qualquer resposta JSON.
function toMovie(row: MovieRow): Movie {
  return { ...row, watched: Boolean(row.watched) };
}

// TODO (aluno): implementar GET /movies
// Passo a passo:
//   1. Busque todos os filmes.
//   2. Responda 200 com o array normalizado: movies.map(toMovie).
app.get("/movies", async (req: Request, res: Response) => {

  try {
    const resp = await db('movies')
    res.status(200).json({ message: resp.map(toMovie) });
  } catch (error) {
    res.status(404).json({ message: error });
  }

});

// TODO (aluno): implementar GET /movies/:id
// Passo a passo:
//   1. Busque o filme.
//   2. Se não existir, responda 404 com { message: 'Filme não encontrado' }.
//   3. Se existir, responda 200 com toMovie(movie).
app.get("/movies/:id", async (req: Request, res: Response) => {
  const id = req.params.id;
  try {
    const resp = await db('movies').where('id', id)
    res.status(200).json({ message: resp.map(toMovie) });
  } catch (error) {
    res.status(404).json({ message: 'Filme não encontrado' });
  }

});

// TODO (aluno): implementar POST /movies
// Passo a passo:
//   1. Aplique o middleware validate(movieSchema) nesta rota (segundo
//      argumento de app.post, antes do handler).
//   2. Insira o registro.
//      O insert() no MySQL retorna apenas [insertId] — é preciso
//      reconsultar o registro para devolver o objeto completo.
//   3. Responda 201 com toMovie(movie).
app.post("/movies", validate(movieSchema), async (req: Request, res: Response) => {
  const resp = req.body
  try {
    const inserir = await db('movies').insert({
      "title": resp.title,
      "director": resp.director,
      "year": resp.year,
      "genre": resp.genre,
      "watched": resp.watched
    })

    const id = await db('movies').where('id', inserir[0])

    res.status(201).json({
      message: id.map(toMovie

      )
    });

  } catch (error) {
    res.status(400).json({ message: error });
  }


});

// TODO (aluno): implementar PUT /movies/:id
// Passo a passo:
//   1. Aplique o middleware validate(movieSchema) nesta rota.
//   2. Verifique se o filme existe;
//      se não existir, responda 404 com { message: 'Filme não encontrado' }.
//   3. Atualize o registro.
//   4. Reconsulte o registro atualizado e responda 200 com toMovie(movie).
app.put("/movies/:id", validate(movieSchema), async (req: Request, res: Response) => {
  const id = req.params.id
  const body = req.body
  try {
    await db('movies').where('id', id)
    try {
      const update = await db('movies').update({
        "title": body.title,
        "director": body.director,
        "year": body.year,
        "genre": body.genre,
        "watched": body.watched
      }).where('id', id)
      const resp2 = await db('movies').where('id', update)
      res.status(200).json({ message: resp2.map(toMovie) })
    } catch (error) {
      res.status(400).json({ message: error })
    }
  } catch (error) {
    res.status(404).json({ message: "Filme não encontrado" });
  }

});


// TODO (aluno): implementar DELETE /movies/:id
// Passo a passo:
//   1. Verifique se o filme existe; se não existir, responda 404 com
//      { message: 'Filme não encontrado' }.
//   2. Remova o registro.
//   3. Responda 204 sem corpo.
app.delete("/movies/:id", async (req: Request, res: Response) => {
  const id = req.params.id
  try {
    const idDelete = await db.select('id').from('movies').where('id', id)
    try {
      await db('movies').where('id', idDelete[0].id).delete()
      res.status(204).json({})
    } catch (error) {
      res.status(400).json({message: "Registro não deletado"})  
    }
    res.status(204)
  } catch (error) {
    res.status(404).json({ message: "Filme não encontrado" });
  }
});

app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});
